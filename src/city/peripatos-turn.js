// At the northwest turn of the Peripatos both ends of its polyline meet
// on the same steep rock. Separate flights used to end 4.5 m apart there.
// The two retained flights and turning platform are an interpretation.
import {BufferGeometry,Float32BufferAttribute,Mesh} from 'three/webgpu';
import {slopeSurface,retainingStone,dressedTread} from './peripatos-stone.js';
import {heightAt} from '../world/athens_heightfield.js';

const landing=.8,run=.35,rise=.19,upper=33,lower=44;
const top=130.5,middle=top-upper*rise,bottom=middle-lower*rise;
const start=-landing-upper*run,end=landing+lower*run;
const entrance=-17.55,exit=24,half=1.84;
const mix=(a,b,t)=>a+(b-a)*t;

function tangent(a,b){
  const x=b[0]-a[0],z=b[1]-a[1],d=Math.hypot(x,z);
  return [x/d,z/d];
}
export function ringTurn(road){
  const [x,z]=road.pts[0],a=tangent(road.pts.at(-2),[x,z]),b=tangent([x,z],road.pts[1]);
  const divisor=1+a[0]*b[0]+a[1]*b[1];
  return s=>{
    const [tx,tz]=s<0?a:b;
    const rx=s ? -tz : -(a[1]+b[1])/divisor;
    const rz=s ? tx : (a[0]+b[0])/divisor;
    return {s,x:x+tx*s,z:z+tz*s,rx,rz};
  };
}
const point=(q,w,h)=>[q.x+q.rx*w,h,q.z+q.rz*w];

export function addWesternDescent(root,stairs,road,material,obstacles){
  // Layout-only studies can run before any terrain is present.
  if(!heightAt(...road.pts[0]))return;
  const station=ringTurn(road),floor=slopeSurface();
  const positions=[],uv=[];
  function quad(a,b,c,d,ua,ub,uc,ud){
    positions.push(...a,...b,...c,...a,...c,...d);
    uv.push(...ua,...ub,...uc,...ua,...uc,...ud);
  }
  function slab(a,b,c,d,s,t){
    quad(a,b,c,d,[0,s*.5],[1,s*.5],[1,t*.5],[0,t*.5]);
  }
  function surface(s,w){
    const q=station(s),x=q.x+w*q.rx,z=q.z+w*q.rz;
    return Math.max(heightAt(x,z),floor(x,z))+.074;
  }
  function level(s,w){
    if(s<start)return Math.max(surface(s,w),mix(surface(entrance,w),top,(s-entrance)/(start-entrance)));
    if(s>end)return Math.max(surface(s,w),mix(bottom,surface(exit,w),(s-end)/(exit-end)));
    return middle-rise/run*(s<-landing?s+landing:s>landing?s-landing:0);
  }
  // Both aprons twist from the crossfall on the hillside to a level
  // tread. Scribe them into the rock so neither outer edge is in the air.
  function apron(lo,hi){
    const rows=Math.ceil((hi-lo)/.42);
    for(let k=0;k<rows;k++){
      const a=station(mix(lo,hi,k/rows)),b=station(mix(lo,hi,(k+1)/rows));
      const corner=(q,j)=>{
        const w=(j/4-1)*half;
        return point(q,w,level(q.s,w));
      };
      for(let j=0;j<8;j++)slab(corner(a,j),corner(a,j+1),corner(b,j+1),corner(b,j),a.s,b.s);
    }
  }
  function step(from,to,y){
    const a=station(from),b=station(to);
    const l=point(a,-half,y-.018),r=point(a,half,y-.018);
    const u=point(b,-half,y-.018),v=point(b,half,y-.018);
    slab(l,r,v,u,from,to);
    slab(u,v,point(b,half,y-.25),point(b,-half,y-.25),0,.24);
    dressedTread(quad,a,b,y,y,half,1);
  }
  apron(entrance,start);
  // The first riser closes the edge of the upper approach. Each following
  // one belongs to the lower edge of the tread immediately above it.
  const lip=station(start);
  slab(point(lip,-half,top),point(lip,half,top),
    point(lip,half,top-rise-.03),point(lip,-half,top-rise-.03),0,rise+.03);
  for(let i=0;i<upper;i++)step(start+i*run,start+(i+1)*run,top-(i+1)*rise);
  step(-landing,0,middle);
  step(0,landing,middle);
  for(let i=0;i<lower;i++)step(landing+i*run,landing+(i+1)*run,middle-(i+1)*rise);
  apron(end,exit);

  const tread=new BufferGeometry();
  tread.setAttribute('position',new Float32BufferAttribute(positions,3));
  tread.setAttribute('uv',new Float32BufferAttribute(uv,2));
  tread.computeVertexNormals();
  const walk=new Mesh(tread,material);
  walk.name='peripatos-northwest-descent';
  walk.userData.walkable=true;
  walk.userData.walkableMaxLift=9;
  walk.castShadow=walk.receiveShadow=true;
  stairs.add(walk);

  // Run each wall in the direction that keeps the dressed ashlar on its
  // outside face. The coping follows the stairs through both returns.
  const walls=[-1,1].map(side=>{
    const stations=[entrance,start,-landing,0,landing,end,exit];
    if(side<0)stations.reverse();
    const w=side*2.04;
    const path=stations.map(s=>{
      const q=station(s);
      return [q.x+w*q.rx,q.z+w*q.rz,side*q.rx,side*q.rz];
    });
    function coping(i,t){
      const s=mix(stations[i-1],stations[i],t);
      const lift=Math.min(1,(s-entrance)/2,(exit-s)/2);
      return level(s,side*half)+.57*lift;
    }
    return {path,width:.45,height:.065,dressed:true,coping};
  });
  const stone=retainingStone(floor,walls,obstacles);
  const cheeks=new Mesh(stone,material);
  cheeks.name='peripatos-northwest-retaining';
  cheeks.castShadow=cheeks.receiveShadow=true;
  root.add(cheeks);
}
