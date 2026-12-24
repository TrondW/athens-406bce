// Level the ground before building on it. Each planned street gets an even
// profile and lies flat from side to side. Each lot is a level terrace at the
// height of its own front door. The step between two lots falls in the
// courts, behind walls. The cuts are made in the height grid itself, so
// houses, streets, plants and feet all share the same ground.
import {checksum} from '../core/baked.js';
import {cityPlan,ready,contains,corners,edgeDistance} from '../city/city-plan.js';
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
  const near=older.filter(({a,b})=>Math.max(a[0],b[0])>box[0]-30&&Math.min(a[0],b[0])<box[1]+30&&Math.max(a[1],b[1])>box[2]-30&&Math.min(a[1],b[1])<box[3]+30)
    .map(({road,a,b})=>({road,a:a[0],b:a[1],u:b[0]-a[0],v:b[1]-a[1],l:(b[0]-a[0])*(b[0]-a[0])+(b[1]-a[1])*(b[1]-a[1])||1}));
  // The same holds for whatever was seated on the slope before.
  const stood=fixed.filter(([x,z,,w,d])=>{const r=Math.hypot(w,d)+20;return x>box[0]-r&&x<box[1]+r&&z>box[2]-r&&z<box[3]+r}).map(([x,z,yaw,w,d])=>({x,z,w,d,r:Math.hypot(w,d)+VERGE+EASE,c:Math.cos(yaw),s:Math.sin(yaw)}));
  // Beyond FAR nothing changes. Per 16 m square, keep what comes closer. The
  // widest road is under 12 m, as the test on e below supposes too.
  const FAR=VERGE+EASE+.1,S=16,reach=FAR+6+S*Math.SQRT1_2+.1,squares=new Map();
  const around=(x,z)=>{
    const i=Math.floor(x/S),j=Math.floor(z/S),k=i*65536+j;let q=squares.get(k);
    if(!q){
      const p=(i+.5)*S,r=(j+.5)*S;
      squares.set(k,q={near:near.filter(({a,b,u,v,l})=>{const t=Math.max(0,Math.min(1,((p-a)*u+(r-b)*v)/l));return Math.hypot(p-a-t*u,r-b-t*v)<reach}),
        stood:stood.filter(o=>Math.abs(p-o.x)<=o.r+S/2&&Math.abs(r-o.z)<=o.r+S/2)});
    }
    return q;
  };
  return (x,z)=>{
    const {near,stood}=around(x,z);if(!near.length&&!stood.length)return 0;
    let best=FAR;
    for(const o of stood){
      const u=x-o.x,v=z-o.z;if(Math.abs(u)>o.r||Math.abs(v)>o.r)continue;
      best=Math.min(best,Math.hypot(Math.max(0,Math.abs(u*o.c-v*o.s)-o.w),Math.max(0,Math.abs(u*o.s+v*o.c)-o.d))-.8);
    }
    for(let i=0;i<near.length;i++){
      const {road,a,b,u,v,l}=near[i],t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/l)),m=x-a-t*u,n=z-b-t*v;
      if(m*m+n*n>(Math.max(0,best+6)+.01)**2)continue;
      const e=Math.hypot(m,n);
      if(e-6<best)best=Math.min(best,e-roadWidthAt(road,x,z)/2);
    }
    const t=1-Math.max(0,Math.min(1,(best-VERGE)/EASE));
    return t*t*(3-2*t);
  };
}
/** Which numbers of `after` differ from `before`: count of runs, then start and length of each, then the new values. */
export function changes(before,after){
  const a=new Uint32Array(before.buffer,before.byteOffset,before.length),b=new Uint32Array(after.buffer,after.byteOffset,after.length),runs=[],values=[];
  for(let i=0;i<b.length;i++)if(a[i]!==b[i]){const from=i;while(i<b.length&&a[i]!==b[i])values.push(b[i++]);runs.push(from,i-from)}
  const out=new Uint32Array(1+runs.length+values.length);out[0]=runs.length/2;out.set(runs,1);out.set(values,1+runs.length);
  return out;
}
function change(data,words){
  const to=new Uint32Array(data.buffer,data.byteOffset,data.length),n=words[0];
  for(let i=0,at=1+2*n;i<n;i++){const from=words[1+2*i],count=words[2+2*i];to.set(words.subarray(at,at+count),from);at+=count}
}
// For tools/bake-city.mjs and its test: the ground before and after.
export const record={on:false};
let profile=null;
// Height of the finished street surface at a point on its centre line.
export const streetLevel=(x,z)=>profile?profile(x,z):undefined;

export function gradeCity(data,N,half,done=ready?.ground){
  if(record.on)record.before=data.slice();
  if(done&&done.start!==checksum(new Uint32Array(data.buffer,data.byteOffset,N*N))){console.info('[athens] city: the bare ground has changed since it was baked, so it is levelled here. Run node tools/bake-city.mjs.');done=null}
  const {streets,lots,sites,quarters,blocks}=cityPlan(),step=2*half/(N-1);
  const range=(lo,hi)=>[Math.max(0,Math.floor((lo+half)/step)),Math.min(N-1,Math.ceil((hi+half)/step))];
  const rim=new Map();
  // The land outside is drawn from 28 m within the border of this grid.
  const last=Math.ceil((28.125+5)*(N-1)/(2*half));
  for(let r=0;r<=last;r++)for(let k=r;k<N-r;k++)for(const e of [k*N+r,k*N+N-1-r,r*N+k,(N-1-r)*N+k])rim.set(e,data[e]);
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
    const lines=ways.map(({pts:[[a,b],[c,d]],width})=>({a,b,u:c-a,v:d-b,l:(c-a)*(c-a)+(d-b)*(d-b),half:width/2}));
    const nearest=(x,z)=>{
      let best=1e9,at=null,k=0;
      for(const s of lines){
        const {a,b,u,v}=s,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/s.l)),m=x-a-t*u,n=z-b-t*v;
        if(best<1e8&&m*m+n*n>(Math.max(0,best+s.half)+.01)**2)continue;
        const e=Math.hypot(m,n)-s.half;
        if(e<best){best=e;at=s;k=t}
      }
      return [best,at&&[at.a+k*at.u,at.b+k*at.v]];
    };
    // The natural margin outside the quarter meets it without a step.
    for(const l of own){
      // Measure on the house's own street, not on whichever is closest.
      const s=Math.sin(l.yaw),c=Math.cos(l.yaw),way=ways.find(w=>w.id===l.street),r=l.d+(way?way.width/2:1.6);
      l.level=level(l.x+s*r,l.z+c*r);
    }
    work.push({q,i0,i1,j0,j1,level,own,nearest,old});
  }
  if(!done)for(const {q,i0,i1,j0,j1,level,own,nearest,old} of work){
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
      const x=i*step-half,z=j*step-half,p=[x,z],inside=contains(q.polygon,p),d=inside?0:edgeDistance(q.polygon,p);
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
  // Streets ease into the natural slope where the coarser land takes over.
  if(!done)for(const [e,y] of rim)data[e]=y;
  // A level terrace for each sanctuary that stands on open ground.
  // Where two come close, each point belongs to the nearer one.
  const pads=sites.filter(s=>s.level===true);
  const from=(s,x,z)=>{const u=x-s.x,v=z-s.z,c=Math.cos(s.yaw),n=Math.sin(s.yaw);return Math.hypot(Math.max(0,Math.abs(u*c-v*n)-s.w),Math.max(0,Math.abs(u*n+v*c)-s.d))};
  if(done){change(data,done.words);for(const [id,y] of done.pads)for(const s of pads)if(s.id===id)s.pad=y}
  else for(const s of pads){
    const r=Math.hypot(s.w,s.d)+16,[i0,i1]=range(s.x-r,s.x+r),[j0,j1]=range(s.z-r,s.z+r),old=untouched([s.x-r,s.x+r,s.z-r,s.z+r]);
    const c=Math.cos(s.yaw),n=Math.sin(s.yaw),cells=[],near=pads.filter(q=>q!==s&&Math.hypot(q.x-s.x,q.z-s.z)<60);let sum=0,count=0;
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const u=i*step-half-s.x,v=j*step-half-s.z,off=Math.hypot(Math.max(0,Math.abs(u*c-v*n)-s.w),Math.max(0,Math.abs(u*n+v*c)-s.d));
      if(off===0){sum+=data[j*N+i];count++}
      if(off<Math.max(13,(s.margin??4)+(s.ease??9))&&!(off&&near.some(q=>from(q,i*step-half,j*step-half)<Math.min(off,(q.margin??4)+1))))cells.push([j*N+i,off,old(i*step-half,j*step-half)]);
    }
    const y=s.pad=pads.find(q=>q.id===s.pad)?.pad??sum/count;
    for(const [k,off,keep] of cells){const t=1-Math.max(0,Math.min(1,(off-(s.margin??4))/(s.ease??9)));data[k]+=(y-data[k])*t*t*(3-2*t)*(off<1?1:1-keep)}
  }
  if(record.on)Object.assign(record,{after:data.slice(),pads:pads.map(s=>[s.id,s.pad])});
  profile=(x,z)=>{
    for(const {q,level,nearest} of work)if(contains(q.polygon,[x,z])||edgeDistance(q.polygon,[x,z])<3){
      const [e,at]=nearest(x,z);
      return at&&e<1?level(...at):level(x,z);
    }
  };
}
