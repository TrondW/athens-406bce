// Local visibility under the actual furnishings. The city bake represents
// the larger shell, and has a much coarser footprint than a stool foot.
import {execFileSync} from 'node:child_process';
import {readFileSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';
import {binary,contactLayer,saveContacts} from './contact-map.mjs';
import {visitFurnishedRooms} from './room-study.mjs';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';

const root=fileURLToPath(new URL('../',import.meta.url));
const work=mkdtempSync(join(tmpdir(),'athens-contact-'));
const tracer=join(work,'baker');
const dest=join(root,'src/data/irradiance/rooms.bin');
const entries=[],layers=[];

function trace(spec,surfaces){
  const floors=surfaces.filter(s=>s.receiver);
  if(!floors.length)throw Error('No floor in '+spec.id);
  // Only surfaces inside the 82 cm visibility radius can contribute.
  const top=Math.max(...floors.map(({g})=>{g.computeBoundingBox();return g.boundingBox.max.y}));
  const tris=[];
  let count=0;
  for(const {g,receiver} of surfaces){
    if(receiver)continue;
    const p=g.attributes.position,index=g.index?.array;
    const n=index?.length??p.count;
    const block=new Float32Array(n*5);
    let t=0;
    for(let i=0;i<n;i+=3){
      const a=index?index[i]:i,b=index?index[i+1]:i+1,c=index?index[i+2]:i+2;
      if(Math.min(p.getY(a),p.getY(b),p.getY(c))>top+.83 ||
         Math.max(p.getY(a),p.getY(b),p.getY(c))<0)continue;
      for(const v of [a,b,c]){
        block[t++]=p.getX(v);block[t++]=p.getY(v);block[t++]=p.getZ(v);
      }
      t+=6;
      count++;
    }
    if(t)tris.push(binary(block.subarray(0,t)));
  }
  for(const {receiver,g} of floors){
    const {min,max}=g.boundingBox,dx=max.x-min.x,dz=max.z-min.z;
    // Target 3 cm spacing. The same XZ axes are used for the floor box
    // and the rotated mosaic plane, independent of either material's UVs.
    const w=Math.ceil(dx*32),h=Math.ceil(dz*32);
    const pixels=new Float32Array(w*h*6);
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
      const i=6*(x+y*w);
      pixels[i]=min.x+(x+.5)*dx/w;
      pixels[i+1]=max.y+.001;
      pixels[i+2]=min.z+(y+.5)*dz/h;
      pixels[i+4]=1;
    }
    const layer=contactLayer(work,tris,count,pixels,w,h);
    entries.push({receiver,w,h,dx,dz});
    layers.push(layer);
  }
}

try{
  execFileSync(process.env.CXX||'c++',['-std=c++17','-O3','-pthread',join(root,'pipeline/radiance/baker.cpp'),'-o',tracer]);
  const get=globalThis.fetch;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(join(root,url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=get;}
  await visitFurnishedRooms(root,trace);
  saveContacts(dest,entries,layers);
}finally{rmSync(work,{recursive:true,force:true})}
