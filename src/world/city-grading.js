// Level the ground before building on it. Each planned street gets an even
// profile and lies flat from side to side. Each lot is a level terrace at the
// height of its own front door. The step between two lots falls in the
// courts, behind walls. The cuts are made in the height grid itself, so
// houses, streets, plants and feet all share the same ground.
import {cityPlan,contains,corners,edgeDistance} from '../city/city-plan.js';
import {ANCIENT_ROADS,roadTrace,roadWidthAt} from '../city/athens_master_plan.js';
import {districtStreets} from '../city/district-streets.js';
import {fixed} from '../city/quarter-outlines.js';

const FADE=9,REACH=6;
// Streets built before the plan have paving, steps and gutters fitted to the
// slope they stand on. Leave their ground alone and ease in beyond the verge.
const VERGE=2.4,EASE=7;
const older=[...ANCIENT_ROADS,...districtStreets.filter(s=>!s.planned)].flatMap(road=>{
  const pts=roadTrace(road);
  return pts.slice(1).map((b,i)=>({road,a:pts[i],b}));
});
function untouched(box){
  const near=older.filter(({a,b})=>Math.max(a[0],b[0])>box[0]-30&&Math.min(a[0],b[0])<box[1]+30&&Math.max(a[1],b[1])>box[2]-30&&Math.min(a[1],b[1])<box[3]+30);
  // The same holds for whatever was seated on the slope before.
  const stood=fixed.filter(([x,z,,w,d])=>{const r=Math.hypot(w,d)+20;return x>box[0]-r&&x<box[1]+r&&z>box[2]-r&&z<box[3]+r}).map(([x,z,yaw,w,d])=>({x,z,w,d,r:Math.hypot(w,d)+VERGE+EASE,c:Math.cos(yaw),s:Math.sin(yaw)}));
  return (x,z)=>{
    let best=1e9;
    for(const o of stood){
      const u=x-o.x,v=z-o.z;if(Math.abs(u)>o.r||Math.abs(v)>o.r)continue;
      best=Math.min(best,Math.hypot(Math.max(0,Math.abs(u*o.c-v*o.s)-o.w),Math.max(0,Math.abs(u*o.s+v*o.c)-o.d))-.8);
    }
    for(const {road,a:[a,b],b:[c,d]} of near){
      const u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1))),e=Math.hypot(x-a-t*u,z-b-t*v);
      if(e-6<best)best=Math.min(best,e-roadWidthAt(road,x,z)/2);
    }
    const t=1-Math.max(0,Math.min(1,(best-VERGE)/EASE));
    return t*t*(3-2*t);
  };
}
let profile=null;
// Height of the finished street surface at a point on its centre line.
export const streetLevel=(x,z)=>profile?profile(x,z):undefined;

export function gradeCity(data,N,half){
  const {streets,lots,sites,quarters,blocks}=cityPlan(),step=2*half/(N-1);
  const range=(lo,hi)=>[Math.max(0,Math.floor((lo+half)/step)),Math.min(N-1,Math.ceil((hi+half)/step))];
  const work=[],greens=blocks.filter(b=>b.open).map(b=>({b,rim:b.polygon.flatMap((p,i)=>{
    const q=b.polygon[(i+1)%b.polygon.length],n=Math.max(1,Math.round(Math.hypot(q[0]-p[0],q[1]-p[1])/4));
    return Array.from({length:n},(_,k)=>[p[0]+(q[0]-p[0])*k/n,p[1]+(q[1]-p[1])*k/n]);
  })}));
  for(const q of quarters){
    const xs=q.polygon.map(p=>p[0]),zs=q.polygon.map(p=>p[1]),pad=FADE+16;
    const [i0,i1]=range(Math.min(...xs)-pad,Math.max(...xs)+pad),[j0,j1]=range(Math.min(...zs)-pad,Math.max(...zs)+pad);
    const w=i1-i0+1,h=j1-j0+1,src=new Float64Array(w*h),soft=new Float64Array(w*h),mid=new Float64Array(w*h);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++)src[j*w+i]=data[(j+j0)*N+i+i0];
    const old=untouched([Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)]);
    // Ease the natural ground over about a house width.
    const r=Math.round(21/step),k=Array.from({length:2*r+1},(_,i)=>Math.exp(-.5*((i-r)*step/9)**2));
    const pass=(from,to,di,dj)=>{for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      let s=0,t=0;
      for(let a=-r;a<=r;a++){const u=i+a*di,v=j+a*dj;if(u<0||v<0||u>=w||v>=h)continue;s+=k[a+r]*from[v*w+u];t+=k[a+r]}
      to[j*w+i]=s/t;
    }};
    pass(src,mid,1,0);pass(mid,soft,0,1);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const g=j*w+i,t=old((i+i0)*step-half,(j+j0)*step-half);
      soft[g]+=(src[g]-soft[g])*t;
    }
    const level=(x,z)=>{
      const u=Math.max(0,Math.min(w-1.001,(x+half)/step-i0)),v=Math.max(0,Math.min(h-1.001,(z+half)/step-j0));
      const i=u|0,j=v|0,a=u-i,b=v-j,g=j*w+i;
      return (soft[g]*(1-a)+soft[g+1]*a)*(1-b)+(soft[g+w]*(1-a)+soft[g+w+1]*a)*b;
    };
    const ways=streets.filter(s=>s.quarter===q.id),own=lots.concat(sites).filter(l=>l.quarter===q.id);
    const nearest=(x,z)=>{
      let best=1e9,p=null;
      for(const s of ways){
        const [[a,b],[c,d]]=s.pts,u=c-a,v=d-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v)));
        const e=Math.hypot(x-a-t*u,z-b-t*v)-s.width/2;
        if(e<best){best=e;p=[a+t*u,b+t*v]}
      }
      return [best,p];
    };
    // The natural margin outside the quarter meets it without a step.
    for(const l of own){
      // Measure on the house's own street, not on whichever is closest.
      const s=Math.sin(l.yaw),c=Math.cos(l.yaw),way=ways.find(w=>w.id===l.street),r=l.d+(way?way.width/2:1.6);
      l.level=level(l.x+s*r,l.z+c*r);
    }
    work.push({q,i0,i1,j0,j1,level,own,nearest,old});
  }
  for(const {q,i0,i1,j0,j1,level,own,nearest,old} of work){
    // An open square is one even floor stretched between the streets round it.
    const floors=greens.filter(({b})=>b.quarter===q.id).map(({b,rim})=>{
      const xs=b.polygon.map(p=>p[0]),zs=b.polygon.map(p=>p[1]);
      const at=rim.map(p=>{const [e,c]=nearest(...p);return [...p,c&&e<2?level(...c):level(...p)]});
      return {b,box:[Math.min(...xs),Math.max(...xs),Math.min(...zs),Math.max(...zs)],height(x,z){
        let s=0,t=0;for(const [u,v,y] of at){const w=1/((u-x)**2+(v-z)**2+.5)**1.5;s+=w*y;t+=w}return s/t;
      }};
    });
    const cells=new Map();
    for(const l of own){
      const box=corners(l),reach=corners({...l,w:l.w+REACH,d:l.d+REACH}),xs=reach.map(p=>p[0]),zs=reach.map(p=>p[1]);
      for(let i=Math.floor(Math.min(...xs)/12);i<=Math.floor(Math.max(...xs)/12);i++)
        for(let j=Math.floor(Math.min(...zs)/12);j<=Math.floor(Math.max(...zs)/12);j++){
          const key=i+','+j;if(!cells.has(key))cells.set(key,[]);cells.get(key).push({l,box});
        }
    }
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const x=i*step-half,z=j*step-half,p=[x,z],inside=contains(q.polygon,p),d=edgeDistance(q.polygon,p);
      if(!inside&&d>FADE)continue;
      let y=level(x,z);
      const about=cells.get(Math.floor(x/12)+','+Math.floor(z/12))??[],lot=about.find(({box})=>contains(box,p));
      const [e,at]=nearest(x,z);
      const green=!lot&&floors.find(({b,box})=>x>box[0]&&x<box[1]&&z>box[2]&&z<box[3]&&contains(b.polygon,p));
      if(lot)y=lot.l.level-.08;
      else if(green)y=green.height(x,z);
      // The drawn ground has a vertex every 4.7 m. Keep the first row behind
      // a front wall at street height, or it would rise through the paving.
      if(at&&e<5){const t=Math.max(0,Math.min(1,(e-(lot?3.4:.6))/(lot?1.6:4)));y=(level(...at)-.05)*(1-t)+y*t}
      // Dig the court back from every wall it would otherwise bury. One face
      // of the drawn ground spans most of a house, so start well outside.
      let dug=false;
      if(!at||e>.5)for(const {l} of about){
        const u=x-l.x,v=z-l.z,c=Math.cos(l.yaw),s=Math.sin(l.yaw);
        const off=Math.hypot(Math.max(0,Math.abs(u*c-v*s)-l.w),Math.max(0,Math.abs(u*s+v*c)-l.d));
        // A sanctuary yard keeps its own level nearly up to the neighbour's wall.
        const top=l.level+.05+.9*Math.max(0,off-(lot?.l.things?1:4.4));
        if(y>top){y=top;dug=true}
      }
      const t=inside?1:1-d/FADE,k=j*N+i,o=old(x,z),keep=o*(lot||dug?.45+.55*o**4:1); // a road that stands keeps all its ground
      data[k]+=(y-data[k])*t*t*(3-2*t)*(1-keep);
    }
  }
  // A level terrace for each sanctuary that stands on open ground.
  for(const s of sites.filter(s=>s.level===true)){
    const r=Math.hypot(s.w,s.d)+16,[i0,i1]=range(s.x-r,s.x+r),[j0,j1]=range(s.z-r,s.z+r),old=untouched([s.x-r,s.x+r,s.z-r,s.z+r]);
    const c=Math.cos(s.yaw),n=Math.sin(s.yaw),cells=[];let sum=0,count=0;
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const u=i*step-half-s.x,v=j*step-half-s.z,off=Math.hypot(Math.max(0,Math.abs(u*c-v*n)-s.w),Math.max(0,Math.abs(u*n+v*c)-s.d));
      if(off===0){sum+=data[j*N+i];count++}
      if(off<13)cells.push([j*N+i,off,old(i*step-half,j*step-half)]);
    }
    const y=s.pad=sum/count;
    for(const [k,off,keep] of cells){const t=1-Math.max(0,Math.min(1,(off-(s.margin??4))/(s.ease??9)));data[k]+=(y-data[k])*t*t*(3-2*t)*(off<1?1:1-keep)}
  }
  profile=(x,z)=>{
    for(const {q,level,nearest} of work)if(contains(q.polygon,[x,z])||edgeDistance(q.polygon,[x,z])<3){
      const [e,at]=nearest(x,z);
      return at&&e<1?level(...at):level(x,z);
    }
  };
}
