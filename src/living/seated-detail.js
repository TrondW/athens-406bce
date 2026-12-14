// Distant crowds. The Blender bake retains the source materials,
// UVs and animation attributes. A missing bake leaves the full scan in use.
import {BufferGeometry, BufferAttribute} from 'three/webgpu';

import {crc32} from './portrait.js';

export const readSeats=bytes=>readFigures(bytes,false);
export const readStanding=bytes=>readFigures(bytes,true);

function readFigures(bytes,standing) {
  const view=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  const invalid=()=>{throw Error('Invalid crowd data')};
  if(bytes.length<8||view.getUint32(0)!==(standing?0x53544e31:0x53454131))invalid();
  const count=view.getUint32(4,true);
  if(!count||count>64)invalid();
  const decoder=new TextDecoder(), rows=new Map();
  let offset=8;
  const word=n=>{
    const value=decoder.decode(bytes.subarray(offset,offset+n)).split('\0')[0];
    offset+=n;
    return value;
  };
  const number=()=>{const value=view.getUint32(offset,true);offset+=4;return value;};
  for(let i=0;i<count;i++){
    if(offset+(standing?76:72)>bytes.length)invalid();
    const name=word(32),slot=word(24),key=name+'/'+slot;
    const vertices=number(),faces=number(),n=number(),f=number();
    const signature=standing?number():undefined;
    const valid=standing?/^citizen_(?!seated_)[a-z_]+$/:/^citizen_seated_[a-z_]+$/;
    if(!valid.test(name)||!/^mat_[a-z_]+$/.test(slot)||rows.has(key)||
      n<3||n>65535||!f||f>=faces||offset+n*44+6*f>bytes.length)invalid();
    const geometry=new BufferGeometry();
    const attributes=[['position',3],['normal',3],['uv',2],['color',3]];
    for(const [label,size] of attributes){
      const a=new Float32Array(n*size);
      for(let j=0;j<n;j++){
        for(let k=0;k<size;k++)a[j*size+k]=view.getFloat32(offset+j*44+4*k,true);
      }
      if(!a.every(Number.isFinite))invalid();
      geometry.setAttribute(label,new BufferAttribute(a,size));
      offset+=4*size;
    }
    offset+=44*(n-1);
    const index=new Uint16Array(f*3);
    for(let j=0;j<index.length;j++,offset+=2){
      index[j]=view.getUint16(offset,true);
      if(index[j]>=n)invalid();
    }
    geometry.setIndex(new BufferAttribute(index,1));
    geometry.computeBoundingBox();
    geometry.computeBoundingSphere();
    rows.set(key,{vertices,faces,geometry,signature});
  }
  if(offset!==bytes.length)invalid();
  return rows;
}

const signatures=new WeakMap();
function signature(attr){
  if(!signatures.has(attr))signatures.set(attr,crc32(attr));
  return signatures.get(attr);
}

let pedestrians;
export function loadStanding(){
  return pedestrians??=fetch(new URL('../data/standing-distance.bin',import.meta.url))
    .then(r=>{if(!r.ok)throw Error(r.statusText);return r.arrayBuffer()})
    .then(data=>readStanding(new Uint8Array(data)))
    .catch(e=>{console.warn('Using original standing models',e);return null});
}

let seats;
export function loadSeats(){
  return seats??=fetch(new URL('../data/seated-distance.bin',import.meta.url))
    .then(r=>{if(!r.ok)throw Error(r.statusText);return r.arrayBuffer()})
    .then(data=>readSeats(new Uint8Array(data)))
    .catch(e=>{console.warn('Using original theatre scans',e);return null});
}

// Keep all parts in a batch at the same quality. Only swap if the closest
// seated body projects to less than 42 pixels. Return at 48 to avoid
// toggling on alternate frames during a slow pan. Camera is in ENU metres.
export function seatDetail(master,rows,source){
  return distanceDetail(master,rows,source,1.4,42,48);
}

// Street groups may contain ten different costumes but share a rig.
// Measure the whole figure against the active projection, including zoom.
// A 21 mm surface displacement projects to < 0.8 px at the return point.
export function standingDetail(master,rows,source){
  return distanceDetail(master,rows,source,2,64,74);
}

function distanceDetail(master,rows,source,bodyHeight,enter,leave){
  const changes=[];
  const matrices=master.instanceMatrix.array;
  for(const mesh of [master,...master.userData._pbrSiblings??[]]){
    const full=mesh.geometry;
    const slot=mesh.name.split(':').at(-1);
    const item=rows.get(source+'/'+slot);
    if(!item||full.attributes.position.count!==item.vertices||full.index?.count!==item.faces*3)continue;
    if(item.signature!==undefined && signature(full.attributes.position)!==item.signature)continue;
    const reduced=new BufferGeometry();
    const g=item.geometry;
    for(const [key,value] of Object.entries(g.attributes))reduced.setAttribute(key,value);
    for(const [key,value] of Object.entries(full.attributes)){
      if(value.isInstancedBufferAttribute)reduced.setAttribute(key,value);
    }
    reduced.setIndex(g.index);
    reduced.boundingSphere=g.boundingSphere;
    reduced.boundingBox=g.boundingBox;
    changes.push({mesh,full,reduced});
  }
  let distant=false;
  return (x,y,z,camera,height)=>{
    if(!changes.length||!master.count)return;
    const m=camera.matrixWorldInverse.elements;
    const focal=.5*height*camera.projectionMatrix.elements[5];
    const pixels=distant?leave:enter;
    let next=focal>0 && camera.isPerspectiveCamera;
    for(let j=0;next && j<master.count;j++){
      const i=16*j;
      const depth=(x-matrices[i+12])*m[2]+(y-matrices[i+13])*m[6]+(z-matrices[i+14])*m[10];
      const scale=Math.hypot(matrices[i+4],matrices[i+5],matrices[i+6]);
      if(depth<scale*(bodyHeight+.25+focal*bodyHeight/pixels))next=false;
    }
    if(next===distant)return;
    distant=next;
    for(const {mesh,full,reduced} of changes)mesh.geometry=distant?reduced:full;
  };
}
