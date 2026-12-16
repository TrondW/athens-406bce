// Indoor floors are much smaller than the city irradiance grid. Compute
// only the near-field loss of diffuse sky from fixed furniture. The AO
// channel leaves direct light, surface colour and the walking mesh intact.
import {BufferAttribute,DataTexture,LinearFilter,LinearMipmapLinearFilter,RedFormat} from 'three/webgpu';
import {couchFeet,tableFeet} from './greek-dining.js';

// Cosine-weighted fraction of a hemisphere covered by the underside
// of a rectangular board. Integrate h² / (π (x² + z² + h²)²) via its
// four boundary terms. The lower surface and floor are parallel.
function edge(a,b,c,h){
  const d=Math.sqrt(h*h+a*a);
  return a/d*(Math.atan(c/d)-Math.atan(b/d));
}
function boardProfile(w,d,h,reach){
  // Symmetry leaves a single quadrant to tabulate per board size.
  // Interpolate the smooth response, keeping sharp leg contacts exact.
  const rate=40,nx=2+Math.floor((w+reach)*rate),nz=2+Math.floor((d+reach)*rate);
  const table=new Float32Array(nx*nz);
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const x=i/rate,z=j/rate;
    table[j*nx+i]=(edge(w+x,z-d,z+d,h)+edge(w-x,z-d,z+d,h)
      +edge(d+z,x-w,x+w,h)+edge(d-z,x-w,x+w,h))/(2*Math.PI);
  }
  return (x,z)=>{
    const u=Math.abs(x)*rate,v=Math.abs(z)*rate;
    const i=Math.floor(u),j=Math.floor(v),k=j*nx+i,a=u-i,b=v-j;
    return (table[k]*(1-a)+table[k+1]*a)*(1-b)
      +(table[k+nx]*(1-a)+table[k+nx+1]*a)*b;
  };
}

// One 224² red channel tile per room, including a three texel gutter.
// The raised border and the cement in South Stoa V share the same map.
export function diningContacts(floors,{rooms,span,couches,tables}){
  const tile=224,pad=3,n=tile-2*pad,width=rooms.length*tile,scale=n/span;
  const bytes=new Uint8Array(width*tile).fill(255);
  const origins=rooms.map(({x,z})=>[x-span/2,z-span/2]);
  const profiles=new Map();
  for(const [r,[west,back]] of origins.entries()){
    function shade(x,z,w,d,reach,visibility){
      const u=(x-west)*scale+pad,v=(z-back)*scale+pad;
      const a=(w+reach)*scale,b=(d+reach)*scale;
      const x0=Math.max(0,Math.floor(u-a)),x1=Math.min(tile,Math.ceil(u+a));
      const z0=Math.max(0,Math.floor(v-b)),z1=Math.min(tile,Math.ceil(v+b));
      for(let j=z0;j<z1;j++)for(let i=x0;i<x1;i++){
        const dx=(i+.5-u)/scale,dz=(j+.5-v)/scale;
        const px=Math.max(0,Math.abs(dx)-w),pz=Math.max(0,Math.abs(dz)-d);
        const q=(px*px+pz*pz)/(reach*reach);
        if(q>=1)continue;
        const k=j*width+r*tile+i;
        bytes[k]=Math.max(64,Math.round(bytes[k]*(1-(1-q)**2*visibility(dx,dz))));
      }
    }
    function fixture(f,bed){
      if(f.x<west||f.x>west+span||f.z<back||f.z>back+span)return;
      const c=Math.cos(f.angle),s=Math.sin(f.angle);
      const sx=bed?Math.max(f.width,f.depth)/1.67:1;
      const sz=bed?Math.min(f.width,f.depth)/.596:1;
      const w=bed ? .835*sx : .355,d=bed ? .298*sz : .21,h=bed ? .337 : f.height-.044;
      const across=Math.abs(s)>.5,key=[w,d,h].join('/'),reach=.62;
      if(!profiles.has(key))profiles.set(key,boardProfile(w,d,h,reach));
      const board=profiles.get(key);
      shade(f.x,f.z,across?d:w,across?w:d,reach,(x,z)=>board(c*x-s*z,s*x+c*z));
      // Approximate the turned foot by a short cylinder. Its angular
      // width narrows quickly so its contact stays local to the leg.
      const radius=bed ? .039*Math.sqrt(sx*sz) : .027;
      for(const [x,z] of bed?couchFeet:tableFeet){
        shade(f.x+c*x*sx+s*z*sz,f.z-s*x*sx+c*z*sz,0,0,.24,(u,v)=>{
          const d=Math.sqrt(u*u+v*v);
          return d<radius ? .5 : Math.asin(radius/d)/Math.PI*h*h/(h*h+d*d);
        });
      }
    }
    for(const f of couches)fixture(f,true);
    for(const f of tables)fixture(f,false);
  }
  const ao=new DataTexture(bytes,width,tile,RedFormat);
  ao.channel=1;
  ao.magFilter=LinearFilter;
  ao.minFilter=LinearMipmapLinearFilter;
  ao.generateMipmaps=true;
  ao.needsUpdate=true;
  for(const mesh of floors){
    const p=mesh.geometry.attributes.position;
    const uv=new BufferAttribute(new Float32Array(p.count*2),2);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i);
      const r=rooms.findIndex(o=>Math.abs(x-o.x)<span/2+.001);
      const [west,back]=origins[r];
      uv.setXY(i,(r*tile+pad+(x-west)*scale)/width,(pad+(z-back)*scale)/tile);
    }
    mesh.geometry.setAttribute('uv1',uv);
    // Both the pebble relief and the stone material are shared with
    // other buildings. Only these instances receive the contact chart.
    mesh.material=mesh.material.clone();
    mesh.material.aoMap=ao;
    mesh.material.aoMapIntensity=.67;
  }
}
