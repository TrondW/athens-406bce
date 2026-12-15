// Composite of SMK KAS255 and KAS2918. Positions are local metres,
// with the feet of the cast set on top of the gold-edged plinth.
import { BufferGeometry, BufferAttribute } from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {pandoraRelief} from './pandora.js';
import {sanctuary,plinthTop,pandoraPosition} from './naos.js';
export const castPosition=[0,plinthTop,sanctuary.centre];

export function readCast(bytes){
  const data=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(data.byteLength<12||data.getUint32(0)!==0x4b323535)throw Error('Missing Pallas cast');
  const n=data.getUint32(4,true),faces=data.getUint32(8,true);
  if(!n||n>65535||!faces||12+8*n+6*faces!==bytes.length)throw Error('Invalid cast size');
  const pos=new Float32Array(n*3),finish=new Float32Array(n*2);
  let offset=12;
  for(let i=0;i<n;i++,offset+=8){
    for(let a=0;a<3;a++)pos[3*i+a]=data.getInt16(offset+2*a,true)/3000;
    finish[2*i]=data.getUint8(offset+6)/255;
    finish[2*i+1]=data.getUint8(offset+7)/255;
  }
  const indices=new Uint16Array(bytes.buffer.slice(bytes.byteOffset+offset,bytes.byteOffset+bytes.length));
  if(indices.some(i=>i>=n))throw Error('Invalid cast index');
  const geometry=new BufferGeometry();
  geometry.setAttribute('position',new BufferAttribute(pos,3));
  geometry.setAttribute('finish',new BufferAttribute(finish,2));
  geometry.setIndex(new BufferAttribute(indices,1));
  geometry.computeVertexNormals();
  return geometry;
}

export async function loadCast(){
  try{
    const response=await fetch(new URL('../data/parthenon-cast.bin',import.meta.url));
    if(!response.ok)throw Error('HTTP '+response.status);
    return readCast(new Uint8Array(await response.arrayBuffer()));
  }catch(error){
    console.warn('Using the simplified Parthenon statue',error);
    return null;
  }
}

// The pedestal figures share the finish and culling of the main sculpture.
// Merge in cast-local coordinates so both the doorway reflection and the
// visibility of the lit and unlit surfaces remain continuous at the dais.
export function templeCast(cast,figures){
  if(!cast || !figures)return cast;
  const pieces=pandoraRelief(figures);
  const shift=pandoraPosition.map((a,k)=>a-castPosition[k]);
  for(const [key,part] of Object.entries(pieces)){
    part.translate(...shift);
    const pos=part.attributes.position;
    const finish=new Float32Array(pos.count*2);
    for(let i=0;i<pos.count;i++){
      finish[i*2]=key==='ivory'?1:0;
      finish[i*2+1]=.62+.36*Math.min(1,Math.max(0,(pos.getZ(i)-shift[2])/.094));
    }
    part.setAttribute('finish',new BufferAttribute(finish,2));
  }
  return mergeGeometries([cast,pieces.gold,pieces.ivory]);
}
