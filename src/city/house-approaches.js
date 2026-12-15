// Two fields on the existing terrain, in unre-based Athens metres.
// R is reduced sky exposure at the masonry. G is compacted soil from
// the stair landings to the edge of nearby roads. No extra ground mesh.
import {DataTexture, RGFormat, LinearFilter, LinearMipmapLinearFilter} from 'three/webgpu';
import {ANCIENT_ROADS,roadWidthAt} from './athens_master_plan.js';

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
    const {width,pts}=road;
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

// Prefer the nearest road approached from the front of the doorway.
// Intersections and rear-facing entries get a small worn landing only.
export function vergeTarget({x,z,rotY},segments) {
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
    if (facing<.20) continue;
    const cost=gap+5*(1-facing);
    if (cost>=best) continue;
    best=cost;
    target={x:x+dx*gap/d,z:z+dz*gap/d,gap};
  }
  return target;
}

export function drawApproaches(data,size,span,left,top,buildings,doors,roads=ANCIENT_ROADS) {
  data.fill(0);
  const scale=size/span;
  const X=x=>(x-left)*scale-.5, Z=z=>(z-top)*scale-.5;
  const lo=n=>Math.max(1,Math.ceil(n)), hi=n=>Math.min(size-2,Math.floor(n));
  for (const {cx,cz,halfW,halfD,rotY} of buildings) {
    const x=X(cx), z=Z(cz), w=halfW*scale, d=halfD*scale;
    const c=Math.cos(rotY), s=Math.sin(rotY), fall=scale*1.22;
    const rx=Math.abs(c)*w+Math.abs(s)*d+fall, rz=Math.abs(c)*d+Math.abs(s)*w+fall;
    const x1=lo(x-rx),x2=hi(x+rx),z1=lo(z-rz),z2=hi(z+rz);
    for (let j=z1;j<=z2;j++) for (let i=x1;i<=x2;i++) {
      const a=Math.max(0,Math.abs(c*(i-x)-s*(j-z))-w);
      const b=Math.max(0,Math.abs(s*(i-x)+c*(j-z))-d);
      const t=(a*a+b*b)/(fall*fall);
      if (t>=1) continue;
      const k=2*(j*size+i);
      data[k]=Math.max(data[k],Math.round(255*(1-t)**3));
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
  const segments=streetSegments(roads);
  let paths=0;
  for (const door of doors) {
    const {x,z,rotY,width}=door;
    const nx=Math.sin(rotY), nz=Math.cos(rotY);
    brush(x+.27*nx,z+.27*nz,width*.72,.96);
    const dest=vergeTarget(door,segments);
    if (!dest) continue;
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
    if (trace.length!==steps) continue;
    paths++;
    for (let k=0;k<steps;k++) {
      const [a,b]=trace[k], t=k/steps;
      const r=1.08+.10*Math.sin(x*.61+t*4)+.36*(1-t)**3+.29*t**5;
      brush(a,b,r,.86+.10*Math.cos(t*5+z*.74));
    }
  }
  return paths;
}

export function layApproaches(buildings,doors) {
  const map=approachTexture();
  const paths=drawApproaches(map.image.data,side,planSpan,originX,originZ,buildings,doors);
  map.needsUpdate=true;
  return {paths,landings:doors.length};
}
