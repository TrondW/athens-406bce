import {residentialPaths,routedLandings} from './residential-paths.js';
import {stillWalked} from './residential-reserves.js';
import {eastBankWalk} from './east-bank-walk.js';
import {fantasy} from '../data/period.js';
// Two fields on the existing terrain, in unre-based Athens metres.
// R is reduced sky exposure at the masonry. G is compacted soil from
// the stair landings to the edge of nearby roads. No extra ground mesh.
import {DataTexture, RGFormat, LinearFilter, LinearMipmapLinearFilter} from 'three/webgpu';
import {ANCIENT_ROADS,roadWidthAt,roadTrace} from './athens_master_plan.js';

export const showApproaches = new URLSearchParams(globalThis.location?.search).get('approaches') !== '0';
export const planSpan = 1792;
export const originX = -1006, originZ = -1016;
const side = 3072;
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

const places=new WeakMap();
function byPlace(doors,x,z){
  let cells=places.get(doors);
  if(!cells){
    places.set(doors,cells=new Map());
    doors.forEach((d,i)=>{const k=Math.floor(d.x/4)+','+Math.floor(d.z/4);if(!cells.has(k))cells.set(k,[]);cells.get(k).push(i)});
  }
  let best=3,index=-1;
  for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const n of cells.get((Math.floor(x/4)+i)+','+(Math.floor(z/4)+j))??[]){
    const d=Math.hypot(doors[n].x-x,doors[n].z-z);
    if(d<best&&doors[n].front!==undefined){best=d;index=n}
  }
  return index;
}

export function layApproaches(buildings,doors,lanes=[]) {
  const map=approachTexture();
  const served=new Set(),traces=[];
  // Follow the service route to the foot of the eastern ramp. It needs
  // both bank traces before the door check can drop either one.
  if(!fantasy)for(const [i,path] of eastBankWalk(residentialPaths).entries()){
    const [x,z]=path.pts[0];
    if(!stillWalked(path))continue;
    // Replanning a quarter renumbers the doors after it. Follow the place.
    let index=routedLandings[i];
    const off=d=>d?.front===undefined?Infinity:Math.hypot(d.x-x,d.z-z);
    if(off(doors[index])>3)index=byPlace(doors,x,z);
    const door=doors[index];
    // A changed parcel can renumber the following doors. Never aim
    // a stale chain at a different household.
    if(door?.front===undefined||Math.hypot(door.x-x,door.z-z)>3)continue;
    served.add(index);
    traces.push(path);
  }
  const paths=drawApproaches(map.image.data,side,planSpan,originX,originZ,buildings,doors,ANCIENT_ROADS,lanes,traces,served);
  map.needsUpdate=true;
  return {paths,landings:doors.length};
}
