import {residentialPaths} from './residential-paths.js';
import {stillWalked} from './residential-reserves.js';
import {eastBankWalk} from './east-bank-walk.js';
import {fantasy} from '../data/period.js';
// Two fields on the existing terrain, in unre-based Athens metres.
// R is reduced sky exposure at the masonry. G is compacted soil from
// the stair landings to the edge of nearby roads. No extra ground mesh.
import {DataTexture, RGFormat, LinearFilter, LinearMipmapLinearFilter} from 'three/webgpu';
import {ANCIENT_ROADS,roadWidthAt,roadTrace,isInsideThemistocleanWall} from './athens_master_plan.js';

export const showApproaches = new URLSearchParams(globalThis.location?.search).get('approaches') !== '0';
// 7/12 m a texel. The chart reaches past the city wall on every side.
export const planSide = 3584;
export const planSpan = planSide*7/12;
export const originX = -1006-512*7/12, originZ = -1016-192*7/12;
const side = planSide;
let plan;

export function approachTexture() {
  if (!plan) {
    plan = new DataTexture(new Uint8Array(side*side*2),side,side,RGFormat);
    plan.name = 'Athens · thresholds and footpaths';
    plan.magFilter = LinearFilter;
    plan.minFilter = LinearMipmapLinearFilter;
    plan.generateMipmaps = true;
    plan.needsUpdate = true;
  }
  return plan;
}

// Precompute segment bounds. Reject the far majority with four compares.
export function streetSegments(roads) {
  const segments=[];
  for (const road of roads) {
    const {width}=road,pts=roadTrace(road);
    const radius=width*.5;
    for (let i=1; i<pts.length; i++) {
      const [x,z]=pts[i-1], [u,v]=pts[i];
      const dx=u-x, dz=v-z, len2=dx*dx+dz*dz;
      if (len2<.0001) continue;
      const limit=radius+16;
      segments.push({road,x,z,dx,dz,radius,inv:1/len2,
        minX:Math.min(x,u)-limit,maxX:Math.max(x,u)+limit,
        minZ:Math.min(z,v)-limit,maxZ:Math.max(z,v)+limit});
    }
  }
  return segments;
}

// Prefer the nearest road ahead of the doorway. A house's main
// entrance can also turn into an adjacent lane running alongside it.
export function vergeTarget({x,z,rotY,front},segments) {
  let best=Infinity, target=null;
  const nx=Math.sin(rotY), nz=Math.cos(rotY);
  for (const seg of segments) {
    if (x<seg.minX || x>seg.maxX || z<seg.minZ || z>seg.maxZ) continue;
    const t=Math.max(0,Math.min(1,((x-seg.x)*seg.dx+(z-seg.z)*seg.dz)*seg.inv));
    const dx=seg.x+t*seg.dx-x, dz=seg.z+t*seg.dz-z;
    const d=Math.sqrt(dx*dx+dz*dz), gap=d-roadWidthAt(seg.road,x,z)*.5;
    if (gap<.55) return null;
    if (gap>16) continue;
    const facing=(dx*nx+dz*nz)/d;
    const lateral=facing<.20;
    if (lateral&&(!front||facing<-.18)) continue;
    // A direct path costs at most 16 m plus a 4 m angle penalty.
    const cost=gap+5*(1-facing)+(lateral?20:0);
    if (cost>=best) continue;
    best=cost;
    if(!lateral){
      target={x:x+dx*gap/d,z:z+dz*gap/d,gap};
      continue;
    }
    // A lateral landing feeds the street obliquely. Lead along it
    // for a couple of paces before the path reaches the kerb. Keep
    // the entire target within the chosen segment.
    const lead=Math.min(1,(.2-facing)*4)*Math.min(2.65,gap*.55);
    const sign=Math.sign(nx*seg.dx+nz*seg.dz);
    const along=Math.max(0,Math.min(1,t+sign*lead*Math.sqrt(seg.inv)))-t;
    const a=dx*gap/d+along*seg.dx,b=dz*gap/d+along*seg.dz;
    target={x:x+a,z:z+b,gap:Math.hypot(a,b)};
  }
  return target;
}

export function drawApproaches(data,size,span,left,top,buildings,doors,roads=ANCIENT_ROADS,lanes=[],traces=[],served=new Set()) {
  data.fill(0);
  const scale=size/span;
  const X=x=>(x-left)*scale-.5, Z=z=>(z-top)*scale-.5;
  const lo=n=>Math.max(1,Math.ceil(n)), hi=n=>Math.min(size-2,Math.floor(n));
  for (const {cx,cz,halfW,halfD,rotY,exposure=1,fade=1.22} of buildings) {
    const x=X(cx), z=Z(cz), w=halfW*scale, d=halfD*scale;
    const c=Math.cos(rotY), s=Math.sin(rotY), fall=scale*fade;
    const rx=Math.abs(c)*w+Math.abs(s)*d+fall, rz=Math.abs(c)*d+Math.abs(s)*w+fall;
    const x1=lo(x-rx),x2=hi(x+rx),z1=lo(z-rz),z2=hi(z+rz);
    for (let j=z1;j<=z2;j++) for (let i=x1;i<=x2;i++) {
      const a=Math.max(0,Math.abs(c*(i-x)-s*(j-z))-w);
      const b=Math.max(0,Math.abs(s*(i-x)+c*(j-z))-d);
      const t=(a*a+b*b)/(fall*fall);
      if (t>=1) continue;
      const k=2*(j*size+i);
      data[k]=Math.max(data[k],Math.round(255*exposure*(1-t)**3));
    }
  }
  const brush=(x,z,r,weight)=>{
    const col=X(x), row=Z(z), radius=r*scale, r2=radius*radius;
    for (let j=lo(row-radius);j<=hi(row+radius);j++) for (let i=lo(col-radius);i<=hi(col+radius);i++) {
      const f=1-((i-col)**2+(j-row)**2)/r2;
      if (f<=0) continue;
      const k=2*(j*size+i)+1;
      data[k]=Math.max(data[k], Math.round(255*weight*f*f));
    }
  };
  // Foot traffic through short residential courts wears bare soil even
  // when neither end of the lane is a metalled road.
  for(const {pts,width} of lanes.concat(traces))for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[u,v]=pts[i];
    const n=Math.ceil(Math.hypot(u-x,v-z)*scale*1.5);
    if(n===0)continue;
    for(let j=0;j<=n;j++){
      const t=j/n,a=x+t*(u-x),b=z+t*(v-z);
      brush(a,b,width*(.77+.072*Math.cos(a*.81)),.67+.075*Math.cos(b*1.68));
    }
  }
  const segments=streetSegments([...roads,...lanes]);
  let paths=0;
  const courts=[];
  for (const [index,door] of doors.entries()) {
    const {x,z,rotY,width}=door;
    const nx=Math.sin(rotY), nz=Math.cos(rotY);
    brush(x+.27*nx,z+.27*nz,width*.72,.96);
    if(served.has(index)){paths++;continue}
    const dest=vergeTarget(door,segments);
    if (!dest) {courts.push(door);continue}
    // Turn gradually away from the stair instead of cutting its corner.
    const reach=Math.min(dest.gap*.48,2.45);
    const steps=Math.ceil(dest.gap*scale*1.5);
    const trace=[];
    for (let step=1; step<=steps; step++) {
      const t=step/steps, q=2*t*(1-t)*reach;
      const a=x+nx*q+(dest.x-x)*t*t, b=z+nz*q+(dest.z-z)*t*t;
      const u=Math.round(X(a)),v=Math.round(Z(b));
      if (u<1 || u>=size-1 || v<1 || v>=size-1) break;
      // The first few samples still touch the house's own shadow.
      if ((a-x)**2+(b-z)**2>.85**2 && data[2*(v*size+u)]>174) break;
      trace.push([a,b]);
    }
    if (trace.length!==steps) {courts.push(door);continue}
    paths++;
    for (let k=0;k<steps;k++) {
      const [a,b]=trace[k], t=k/steps;
      const r=1.08+.10*Math.sin(x*.61+t*4)+.36*(1-t)**3+.29*t**5;
      brush(a,b,r,.86+.10*Math.cos(t*5+z*.74));
    }
  }
  // Back lanes rarely have a named road. Ease each isolated landing
  // into the nearest existing track or neighbouring doorstep. Stop
  // before another footing and feather the end into grass where no
  // path is nearby. No route or collision surface depends on this.
  const trails=[];
  for(const {x,z,rotY,width,front} of courts){
    if(front===undefined)continue; // service shafts and cellar hatches
    const nx=Math.sin(rotY),nz=Math.cos(rotY);
    const drift=Math.sin(.36*x+.81*z),swing=Math.cos(.79*x-.54*z);
    const pace=.59/scale,reach=front?7:4.6;
    let best=Infinity,trail;
    for(const curve of [drift*.34,.95,-.95,1.76,-1.76]){
      const track=[];
      for(let d=.4;d<reach;d+=pace){
        const turn=curve*Math.min(1,d/3.5);
        const forward=d*Math.cos(turn*.56),side=d*Math.sin(turn*.56);
        const a=x+nx*forward+nz*side,b=z+nz*forward-nx*side;
        const u=Math.round(X(a)),v=Math.round(Z(b));
        if(u<1||u>=size-1||v<1||v>=size-1)break;
        const k=2*(v*size+u);
        if(d>.87&&data[k]>102)break;
        track.push([a,b]);
        if(d>1.8&&data[k+1]>80){
          const cost=d+Math.abs(curve)*1.35;
          if(cost<best){best=cost;trail=track}
          break;
        }
      }
      if(!trail)trail=track.slice(0,Math.ceil((2.8+.78*swing+.46*drift)/pace));
    }
    if(trail?.length)trails.push({trail,width,joined:Number.isFinite(best),drift});
  }
  // Evaluate before stamping so nearby landings keep the same result
  // when houses are loaded in reverse order.
  for(const {trail,width,joined,drift} of trails){
    for(let j=0;j<trail.length;j++){
      const [x,z]=trail[j],t=(j+1)/trail.length;
      const wear=joined?.69-.22*Math.sin(Math.PI*t):.82*(1-t)**1.18;
      brush(x,z,Math.max(.71,width*.57)+.15*Math.sin(drift*4+t*5),wear);
    }
  }
  return paths;
}

// Feet keep a paved street bare from kerb to kerb. Without this the turf of the
// open ground, and the verge of a main road that the street runs into, would
// stand green between its stones.
export function treadStreets(data,size,span,left,top,streets){
  const scale=size/span,fade=.55;
  for(const {pts:[a,b],width} of streets){
    const l=Math.hypot(b[0]-a[0],b[1]-a[1]),u=(b[0]-a[0])/l,v=(b[1]-a[1])/l,h=width/2,r=h+fade;
    const lo=(p,q,o)=>Math.max(1,Math.ceil((Math.min(p,q)-r-o)*scale-.5)),hi=(p,q,o)=>Math.min(size-2,Math.floor((Math.max(p,q)+r-o)*scale-.5));
    for(let j=lo(a[1],b[1],top);j<=hi(a[1],b[1],top);j++)for(let i=lo(a[0],b[0],left);i<=hi(a[0],b[0],left);i++){
      const x=left+(i+.5)/scale-a[0],z=top+(j+.5)/scale-a[1],s=x*u+z*v,t=Math.abs(z*u-x*v);
      const out=Math.max(t-h,-s,s-l);
      if(out>=fade)continue;
      const k=2*(j*size+i)+1;
      data[k]=Math.max(data[k],Math.round(255*Math.min(1,1-out/fade)));
    }
  }
}

// Hens, goats, children and buckets of slops: nobody lets grass stand against a
// house in town. The ground is trodden thin for some three metres round it, in
// uneven patches down to the bare earth, and quite bare on the work places in `bare` ([x, z, radius]).
export function treadYards(data,size,span,left,top,houses,bare=[]){
  const scale=size/span,X=x=>(x-left)*scale-.5,Z=z=>(z-top)*scale-.5;
  const lo=n=>Math.max(1,Math.ceil(n)),hi=n=>Math.min(size-2,Math.floor(n));
  const uneven=(x,z)=>.5+.27*Math.sin(x*.83+1.9*Math.sin(z*.47))+.23*Math.sin(z*1.21-1.6*Math.sin(x*.61));
  // Half of the pattern belongs to a whole row or column of the map.
  // sin(a+b) is put together from the two halves, so no texel needs a sine of its own.
  const row=Array.from({length:4},()=>new Float64Array(size)),column=Array.from({length:4},()=>new Float64Array(size)),[zs,zc,zS,zC]=row,[xs,xc,xS,xC]=column;
  for(let i=0;i<size;i++){
    const x=left+(i+.5)/scale,z=top+(i+.5)/scale,q=1.9*Math.sin(z*.47),p=1.6*Math.sin(x*.61);
    xs[i]=Math.sin(x*.83);xc[i]=Math.cos(x*.83);zs[i]=Math.sin(q);zc[i]=Math.cos(q);
    zS[i]=Math.sin(z*1.21);zC[i]=Math.cos(z*1.21);xS[i]=Math.sin(p);xC[i]=Math.cos(p);
  }
  for(const {cx,cz,halfW,halfD,rotY} of houses){
    const c=Math.cos(rotY),s=Math.sin(rotY),fall=4.6,rx=Math.abs(c)*halfW+Math.abs(s)*halfD+fall,rz=Math.abs(s)*halfW+Math.abs(c)*halfD+fall;
    for(let j=lo(Z(cz-rz));j<=hi(Z(cz+rz));j++)for(let i=lo(X(cx-rx));i<=hi(X(cx+rx));i++){
      const x=left+(i+.5)/scale,z=top+(j+.5)/scale,a=Math.max(0,Math.abs(c*(x-cx)-s*(z-cz))-halfW),b=Math.max(0,Math.abs(s*(x-cx)+c*(z-cz))-halfD),d=Math.sqrt(a*a+b*b)/fall;
      if(d>=1)continue;
      const k=2*(j*size+i)+1;
      if(255*(1-d*d)*.8401<data[k])continue;                      // it is barer here already
      const w=.5+.27*(xs[i]*zc[j]+xc[i]*zs[j])+.23*(zS[j]*xC[i]-zC[j]*xS[i]),v=(1-d*d)*(.10+.74*w*Math.sqrt(w));
      data[k]=Math.max(data[k],Math.round(255*v));
    }
  }
  for(const [cx,cz,r] of bare)for(let j=lo(Z(cz-r));j<=hi(Z(cz+r));j++)for(let i=lo(X(cx-r));i<=hi(X(cx+r));i++){
    const x=left+(i+.5)/scale,z=top+(j+.5)/scale,d=Math.hypot(x-cx,z-cz)/r+.22*(uneven(x*1.7,z*1.7)-.5);
    if(d>=1)continue;
    const k=2*(j*size+i)+1,t=Math.min(1,(1-d)/.38);
    data[k]=Math.max(data[k],Math.round(255*.88*t*t*(3-2*t)));
  }
}

// Nor does an earth road stop at a line. Carts swing wide, walkers keep to the
// side, dust blows over: bare tongues run a hand to three paces out into the
// turf, and between them the grass comes up to the ruts.
export function treadRoadsides(data,size,span,left,top,roads){
  const scale=size/span;
  const drift=(x,z)=>.5+.26*Math.sin(x*.52+2.1*Math.sin(z*.31))+.24*Math.sin(z*.67-1.7*Math.sin(x*.43));
  for(const road of roads){
    const pts=roadTrace(road);
    for(let i=1;i<pts.length;i++){
      const [ax,az]=pts[i-1],[bx,bz]=pts[i],l=Math.hypot(bx-ax,bz-az);
      if(l<.01)continue;
      const u=(bx-ax)/l,v=(bz-az)/l,h=roadWidthAt(road,(ax+bx)/2,(az+bz)/2)/2,r=h+2.9;
      const lo=(p,q,o)=>Math.max(1,Math.ceil((Math.min(p,q)-r-o)*scale-.5)),hi=(p,q,o)=>Math.min(size-2,Math.floor((Math.max(p,q)+r-o)*scale-.5));
      for(let j=lo(az,bz,top);j<=hi(az,bz,top);j++)for(let n=lo(ax,bx,left);n<=hi(ax,bx,left);n++){
        const x=left+(n+.5)/scale,z=top+(j+.5)/scale,s=Math.max(0,Math.min(l,(x-ax)*u+(z-az)*v)),d=Math.hypot(x-ax-s*u,z-az-s*v)-h;
        const reach=3.6*drift(x,z)-.75;
        if(d>=reach||d<-1.2)continue;
        const k=2*(j*size+n)+1,t=Math.min(1,(reach-d)/1.5);
        data[k]=Math.max(data[k],Math.round(255*.80*t*t*(3-2*t)));
      }
    }
  }
}

// Where two ways meet, wheels and feet cut the corners: [x, z, radius] of the
// ground they keep bare, a little beyond both roadways.
export function crossings(roads,streets){
  const all=[...roads.map(r=>({pts:roadTrace(r),half:(x,z)=>roadWidthAt(r,x,z)/2,main:true})),...streets.map(s=>({pts:s.pts,half:()=>s.width/2}))];
  for(const a of all){const X=a.pts.map(p=>p[0]),Z=a.pts.map(p=>p[1]);a.box=[Math.min(...X),Math.min(...Z),Math.max(...X),Math.max(...Z)]}
  const near=([x,z],{pts})=>{
    let best={d:Infinity};
    for(let i=1;i<pts.length;i++){
      const [a,b]=pts[i-1],u=pts[i][0]-a,v=pts[i][1]-b,t=Math.max(0,Math.min(1,((x-a)*u+(z-b)*v)/(u*u+v*v||1))),p=[a+u*t,b+v*t],d=Math.hypot(x-p[0],z-p[1]);
      if(d<best.d)best={d,p};
    }
    return best;
  };
  const spots=[];
  for(const a of all)for(const end of [a.pts[0],a.pts.at(-1)])for(const b of all){
    if(b===a||!b.main&&!a.main||end[0]<b.box[0]-16||end[0]>b.box[2]+16||end[1]<b.box[1]-16||end[1]>b.box[3]+16)continue;
    const {d,p}=near(end,b);
    if(d>b.half(...end)+4)continue;
    spots.push([(end[0]+p[0])/2,(end[1]+p[1])/2,a.half(...end)+b.half(...p)+2.6]);
    break;
  }
  const mains=all.filter(a=>a.main);
  mains.forEach((a,i)=>{for(const b of mains.slice(0,i))for(let m=1;m<a.pts.length;m++){
    const lo=k=>Math.min(a.pts[m-1][k],a.pts[m][k]),hi=k=>Math.max(a.pts[m-1][k],a.pts[m][k]);
    if(hi(0)<b.box[0]||lo(0)>b.box[2]||hi(1)<b.box[1]||lo(1)>b.box[3])continue;
    for(let n=1;n<b.pts.length;n++){
    const [p,q,r,s]=[a.pts[m-1],a.pts[m],b.pts[n-1],b.pts[n]],u=[q[0]-p[0],q[1]-p[1]],v=[s[0]-r[0],s[1]-r[1]],k=u[0]*v[1]-u[1]*v[0];
    if(Math.abs(k)<1e-6)continue;
    const t=((r[0]-p[0])*v[1]-(r[1]-p[1])*v[0])/k,w=((r[0]-p[0])*u[1]-(r[1]-p[1])*u[0])/k;
    if(t<0||t>1||w<0||w>1)continue;
    const x=p[0]+u[0]*t,z=p[1]+u[1]*t;
    spots.push([x,z,a.half(x,z)+b.half(x,z)+2.6]);
  }}});
  return spots;
}

// The footway between a road and the houses along it. It was once a sheet of
// gravel laid on the ground, and its corners cut the grass in sharp triangles.
// Now it is wear in the ground itself, and thins out unevenly at every side.
export function treadFootways(data,size,span,left,top,ways){
  const scale=size/span,most=1.5;
  for(const {x:cx,z:cz,yaw,w,d} of ways){
    const c=Math.cos(yaw),s=Math.sin(yaw),rx=Math.abs(c)*w+Math.abs(s)*d+most,rz=Math.abs(s)*w+Math.abs(c)*d+most;
    const lo=(n,o)=>Math.max(1,Math.ceil((n-o)*scale-.5)),hi=(n,o)=>Math.min(size-2,Math.floor((n-o)*scale-.5));
    for(let j=lo(cz-rz,top);j<=hi(cz+rz,top);j++)for(let i=lo(cx-rx,left);i<=hi(cx+rx,left);i++){
      const x=left+(i+.5)/scale,z=top+(j+.5)/scale,a=Math.abs(c*(x-cx)-s*(z-cz))-w,b=Math.abs(s*(x-cx)+c*(z-cz))-d;
      const fade=1.05+.25*Math.sin(x*.83+1.9*Math.sin(z*.47))+.2*Math.sin(z*1.21-1.6*Math.sin(x*.61));
      const out=(Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(0,Math.max(a,b))+.3)/(fade+.3);
      if(out>=1)continue;
      const k=2*(j*size+i)+1,t=1-Math.max(0,out);
      data[k]=Math.max(data[k],Math.round(255*.94*t*t*(3-2*t)));
    }
  }
}

/** The wear between the paths: road sides, the ground about the houses in town, and work places. */
export function treadGround(buildings,lanes,bare,streets=[],ways=[]){
  const map=approachTexture(),at=[map.image.data,side,planSpan,originX,originZ];
  treadRoadsides(...at,[...ANCIENT_ROADS,...lanes.filter(r=>!r.planned)]);
  treadYards(...at,buildings.filter(b=>b.halfW>2.4&&b.halfD>2.4&&isInsideThemistocleanWall(b.cx,b.cz)),bare.concat(crossings(ANCIENT_ROADS,streets)));
  treadFootways(...at,ways);
  map.needsUpdate=true;
}

export function layApproaches(buildings,doors,lanes=[],streets=[]) {
  const map=approachTexture();
  const served=new Set(),traces=[],number=new Map(doors.map((d,i)=>[d.door,i]));
  // Follow the service route to the foot of the eastern ramp. It needs
  // both bank traces before the door check can drop either one.
  if(!fantasy)for(const path of eastBankWalk(residentialPaths)){
    if(!stillWalked(path))continue;
    // A route belongs to a door. Without that door, nobody walks it.
    const index=number.get(path.door);
    if(index===undefined)continue;
    // Solved before that door moved. The route must be solved again.
    const door=doors[index],[x,z]=path.pts[0];
    if(Math.hypot(door.x-x,door.z-z)>3)continue;
    served.add(index);
    traces.push(path);
  }
  const paths=drawApproaches(map.image.data,side,planSpan,originX,originZ,buildings,doors,ANCIENT_ROADS,lanes,traces,served);
  treadStreets(map.image.data,side,planSpan,originX,originZ,streets);
  map.needsUpdate=true;
  return {paths,landings:doors.length};
}
