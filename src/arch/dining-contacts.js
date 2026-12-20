// Indoor floors are much smaller than the city irradiance grid. Compute
// only the near-field loss of diffuse sky from fixed furniture. The AO
// channel leaves direct light, surface colour and the walking mesh intact.
import {BufferAttribute,DataTexture,DoubleSide,LinearFilter,LinearMipmapLinearFilter,RedFormat} from 'three/webgpu';
import {porticoWall} from './south-stoa-portico.js';
import {couchFeet,tableFeet} from './greek-dining.js';

function contactMap(bytes,width,height){
  const map=new DataTexture(bytes,width,height,RedFormat);
  map.channel=1;
  map.minFilter=LinearMipmapLinearFilter;
  map.magFilter=LinearFilter;
  map.generateMipmaps=true;
  map.needsUpdate=true;
  return map;
}

// The city probes span several dining bays. Keep near-field darkening on
// the inside of the actual partitions. A finite perpendicular return of
// length r obscures (1 - d / hypot(d,r)) / 2 of the cosine-weighted sky
// at distance d. Include a diffuse return from the pale lime plaster.
export function southStoaWallContacts(meshes,plan){
  const {rooms,W,floor,wallH,doorH}=plan,publicSide=porticoWall(plan);
  const width=1024,rows=64,height=rows*4,pad=4;
  const bytes=new Uint8Array(width*height).fill(255);
  const {south,north}=rooms[0];
  const vis=(d,r)=>.63+.37*d/Math.hypot(d,r);
  // The rear wall spans the entire building. Front wall fragments share
  // one strip aligned with it. The cross walls share a depth profile.
  for(let i=0;i<width;i++){
    const x=W*((i+.5)/width-.5),z=south+W*(i+.5-pad)/width;
    const room=rooms.find(r=>x<r.west+.20)??rooms.at(-1);
    const edge=Math.max(0,Math.min(x-room.east,room.west-x));
    const side=vis(edge,.94);
    const jamb=room.door==null ? Infinity : Math.max(0,Math.abs(x-room.door)-.68);
    for(let j=0;j<rows;j++){
      const y=wallH*Math.min(1,Math.max(0,(j+.5-pad)/(rows-2*pad)));
      const k=i+j*width;
      const level=255*vis(y,1.34)*vis(wallH-y,1.18);
      bytes[k]=Math.round(level*side);
      bytes[k+3*rows*width]=Math.round(255*publicSide(room,x,y));
      const shade=Number.isFinite(jamb)?vis(Math.hypot(jamb,Math.max(0,y-doorH)),.26):1;
      bytes[k+rows*width]=Math.round(level*side*shade);
      if(z<north+.5)bytes[k+2*rows*width]=Math.round(level*vis(Math.max(0,z-south),.94)
        *vis(Math.max(0,north-z),.94));
    }
  }
  const map=contactMap(bytes,width,height);
  for(const mesh of meshes){
    const {position:p,normal:n}=mesh.geometry.attributes;
    const uv=new BufferAttribute(new Float32Array(p.count*2),2);
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),z=p.getZ(i),v=pad+(p.getY(i)-floor)/wallH*(rows-2*pad);
      if(n.getZ(i)>.5&&Math.abs(z-south)<.025)uv.setXY(i,.5+x/W,v/height);
      else if(n.getZ(i)<-.5&&Math.abs(z-north)<.025)uv.setXY(i,.5+x/W,(rows+v)/height);
      else if(Math.abs(n.getX(i))>.5&&rooms.some(r=>
        Math.abs(x-(n.getX(i)>0?r.east:r.west))<.025))
        uv.setXY(i,pad/width+(z-south)/W,(rows*2+v)/height);
      else if(n.getZ(i)>.5&&Math.abs(z-north-.41)<.025)
        uv.setXY(i,.5+x/W,(rows*3+v)/height);
      else uv.setXY(i,.5,5/8);
    }
    mesh.geometry.setAttribute('uv1',uv);
    mesh.material=mesh.material.clone();
    mesh.material.aoMap=map;
    // The sun grazes the back wall in the morning. At the return the
    // inside face is only centimetres from the receiver. Include the
    // exterior face so a filtered shadow sees the full wall thickness.
    mesh.material.shadowSide=DoubleSide;
  }
}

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

function contactPainter(bytes,{width,height,stride=width,scale,originX,originZ,offset=0}){
  return (x,z,w,d,reach,visibility)=>{
    const u=x*scale+originX,v=z*scale+originZ;
    const a=(w+reach)*scale,b=(d+reach)*scale;
    const x0=Math.max(0,Math.floor(u-a)),x1=Math.min(width,Math.ceil(u+a));
    const z0=Math.max(0,Math.floor(v-b)),z1=Math.min(height,Math.ceil(v+b));
    for(let j=z0;j<z1;j++)for(let i=x0;i<x1;i++){
      const dx=(i+.5-u)/scale,dz=(j+.5-v)/scale;
      const px=Math.max(0,Math.abs(dx)-w),pz=Math.max(0,Math.abs(dz)-d);
      const q=(px*px+pz*pz)/(reach*reach);
      if(q>=1)continue;
      const k=j*stride+offset+i;
      bytes[k]=Math.max(64,Math.round(bytes[k]*(1-(1-q)**2*visibility(dx,dz))));
    }
  };
}

// A four-centimetre texel resolves the serving stands and both rows of
// supports. Use one chart for the paving and the projecting stylobate.
export function southStoaPorticoContacts(mesh,{W,D,rooms,inner,columns,exterior,stands,walls}){
  const start=rooms[0].north+.41;
  const width=2048,height=256,scale=Math.min((width-32)/W,(height-24)/(D/2-start));
  const ox=width/2,oz=10-start*scale;
  const bytes=new Uint8Array(width*height).fill(255);
  const shade=contactPainter(bytes,{width,height,scale,originX:ox,originZ:oz});
  // A cylinder covers an angular fraction asin(r/d)/pi. At the low
  // square Ionic plinth, use the near edge if it hides more of the sky.
  const cylinder=(d,r)=>d<=r ? .5 : Math.asin(r/d)/Math.PI;
  const base=inner.radius,step=.17*inner.diameter;
  for(const x of inner.xs)shade(x,inner.z,base,base,.94,(u,v)=>{
    const q=Math.max(0,Math.abs(u)-base),r=Math.max(0,Math.abs(v)-base);
    const d=Math.sqrt(q*q+r*r);
    return Math.max(.5*(1-d/Math.hypot(d,step)),cylinder(Math.hypot(u,v),inner.diameter/2));
  });
  const radius=exterior.diameter/2;
  for(const [x,z] of columns)
    shade(x,z,radius,radius,.64,(u,v)=>cylinder(Math.hypot(u,v),radius));
  // Weight each finite wall by the angle between its ends. This softens
  // the returns at a doorway and keeps adjoining bays from doubling up.
  const front=walls.filter(w=>Math.abs(w.z+w.depth/2-start)<.001);
  function wallLoss(u,d,h){
    const v=Math.max(.02,Math.abs(d));
    const span=(h+u)/Math.hypot(h+u,v)+(h-u)/Math.hypot(h-u,v);
    return .225*span*(1-v/Math.hypot(v,.48));
  }
  for(const {x,width:w} of front)
    shade(x,start,w/2,0,1.22,(u,v)=>v>=0?wallLoss(u,v,w/2):0);
  const side=(D/2-start)/2;
  for(const sign of [-1,1])shade(sign*(W-1)/2,start+side,0,side,1.16,(u,v)=>wallLoss(v,u,side));
  for(const s of stands){
    if(s.z<start)continue;
    const w=s.width/2,d=s.depth/2;
    shade(s.x,s.z,w,d,.72,boardProfile(w,d,s.height-.044,.72));
    for(const a of [-1,1])for(const b of [-1,1])
      shade(s.x+a*.59,s.z+b*.237,0,0,.28,(u,v)=>cylinder(Math.hypot(u,v),.036));
  }
  const p=mesh.geometry.attributes.position;
  const uv=new BufferAttribute(new Float32Array(p.count*2),2);
  for(let i=0;i<p.count;i++)
    uv.setXY(i,(p.getX(i)*scale+ox)/width,(p.getZ(i)*scale+oz)/height);
  mesh.geometry.setAttribute('uv1',uv);
  mesh.material=mesh.material.clone();
  mesh.material.aoMap=contactMap(bytes,width,height);
  mesh.material.aoMapIntensity=.8;
}

// One 224² red channel tile per room, including a three texel gutter.
// The raised border and the cement in South Stoa V share the same map.
export function diningContacts(floors,{rooms,span,couches,tables}){
  const tile=224,pad=3,n=tile-2*pad,width=rooms.length*tile,scale=n/span;
  const bytes=new Uint8Array(width*tile).fill(255);
  const origins=rooms.map(({x,z})=>[x-span/2,z-span/2]);
  const profiles=new Map();
  for(const [r,[west,back]] of origins.entries()){
    const shade=contactPainter(bytes,{width:tile,height:tile,stride:width,scale,
      originX:pad-west*scale,originZ:pad-back*scale,offset:r*tile});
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
  const ao=contactMap(bytes,width,tile);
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

// Resolve the narrow vessel feet at one centimetre per texel. Matching
// settings share one row even when their tables face different directions.
export function serviceContacts(mesh,stands,floor){
  const layouts=new Map();
  const chart=stands.map(({s,feet})=>{
    const key=JSON.stringify([s.setting,feet]);
    if(!layouts.has(key))layouts.set(key,{s,feet,row:layouts.size});
    return layouts.get(key).row;
  });
  const width=160,rows=80,height=rows*layouts.size,scale=100;
  const bytes=new Uint8Array(width*height).fill(255);
  for(const {s,feet,row} of layouts.values()){
    const shade=contactPainter(bytes,{width,height:rows,scale,
      originX:width/2,originZ:rows/2,offset:row*rows*width});
    for(const [x,z,r] of feet)shade(x,z,0,0,3*r,(a,b)=>{
      const d=Math.hypot(a,b);
      return d<=r ? .88 : Math.asin(r/d)/Math.PI;
    });
    if(s.setting==='mixing')shade(-.572,.056,.085,.265,.035,()=>.54);
  }
  const {position:p,normal}=mesh.geometry.attributes;
  const uv=new BufferAttribute(new Float32Array(p.count*2),2);
  for(const [card,{s,first,end}] of stands.entries()){
    const row=chart[card];
    const c=Math.cos(s.angle),a=Math.sin(s.angle);
    for(let i=first;i<end;i++){
      // The vertical rim shares its height with the top chamfer but
      // must not interpolate down through the other tabletops' charts.
      if(normal.getY(i)<.5||p.getY(i)<floor+s.height-.011)continue;
      const x=p.getX(i)-s.x,z=p.getZ(i)-s.z;
      uv.setXY(i,.5+(c*x-a*z)*scale/width,((row+.5)*rows+(a*x+c*z)*scale)/height);
    }
  }
  mesh.geometry.setAttribute('uv1',uv);
  mesh.material=mesh.material.clone();
  mesh.material.aoMap=contactMap(bytes,width,height);
  mesh.material.aoMapIntensity=.88;
}

// A single footprint for the six headrests. Rotate the receiving linen
// into each cushion's own axes so the falloff follows its rounded corners.
export function pillowContacts(mesh,couches){
  const width=128,height=80,cx=102,cz=40,scale=64;
  const bytes=new Uint8Array(width*height);
  for(let j=0;j<height;j++)for(let i=0;i<width;i++){
    const x=(i+.5-cx)/(.175*scale),z=(j+.5-cz)/(.233*scale);
    const r=Math.pow(x**4+z**4,.25);
    const t=Math.max(0,Math.min(1,(r-.77)/.61));
    bytes[i+width*j]=Math.round(255*(.36+.64*t*t*(3-2*t)));
  }
  const p=mesh.geometry.attributes.position;
  const uv=new BufferAttribute(new Float32Array(p.count*2),2);
  for(const {f,sx,sz,x,z,angle,first,end,after} of couches){
    const c=Math.cos(f.angle),s=Math.sin(f.angle),a=Math.cos(angle),b=Math.sin(angle);
    // The lower packed side of the bolster compresses the mattress.
    // Only the head end carries a cushion. Any linen at the foot of the
    // couch is an independent runner, and must stay above the bedding.
    for(let i=end;i<after;i++){
      const dx=p.getX(i)-f.x,dz=p.getZ(i)-f.z;
      if(c*dx-s*dz>0)p.setY(i,p.getY(i)-.025);
    }
    for(let i=first;i<end;i++){
      const dx=p.getX(i)-f.x,dz=p.getZ(i)-f.z;
      const u=(c*dx-s*dz)/sx-x,v=(s*dx+c*dz)/sz-z;
      uv.setXY(i,(cx+scale*(a*u-b*v))/width,(cz+scale*(b*u+a*v))/height);
    }
  }
  mesh.geometry.setAttribute('uv1',uv);
  mesh.material=mesh.material.clone();
  mesh.material.aoMap=contactMap(bytes,width,height);
  mesh.material.aoMapIntensity=.82;
}
