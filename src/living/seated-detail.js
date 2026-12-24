// Distant crowds. The Blender bake retains the source materials,
// UVs and animation attributes. A missing bake leaves the full scan in use.
import {BufferGeometry, BufferAttribute, InstancedMesh} from 'three/webgpu';

import {crc32} from './portrait.js';
import {distantDrape} from './standing-drape.js';
import {reducedSheet,streetSheet} from './surface-tier.js';
import {carryRole} from '../core/roles.js';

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

// A single costume can run from the orchestra to the uppermost bench.
// Keep clothing intact. Hair, beards and sandals stay on the closer
// whole-row thresholds. The optional audience list owns both skin draws.
export function seatDetail(master,rows,source,audience){
  return distanceDetail(master,rows,source,1.4,42,48,undefined,audience);
}

// Street groups may contain ten different costumes but share a rig.
// Measure the whole figure against the active projection, including zoom.
// A 21 mm surface displacement projects to < 0.8 px at the return point.
export function standingDetail(master,rows,source,order){
  const choose=distanceDetail(master,rows,source,2,64,74,order);
  const slot=master.material?.userData?.citizen?.slotName;
  if(!order||!rows.has(source+'/mat_skin')||!(slot==='mat_chiton'||slot==='mat_himation'))return choose;
  const full=master.geometry;
  let cloth;
  distantDrape(full).then(reduced=>{
    if(reduced)cloth=switchDetail(master,[{mesh:master,full,reduced}],2,16,20);
  });
  return (x,y,z,camera,height)=>{
    choose(x,y,z,camera,height);
    cloth?.(x,y,z,camera,height);
  };
}

// The longest edge error on the fitted cloth and hair is 4 mm. At the
// return threshold this projects to less than 0.4 px on a standing figure.
export function portraitDetail(master){
  const changes=[];
  for(const mesh of [master,...master.userData._pbrSiblings??[]]){
    const full=mesh.geometry;
    // Across the street, fit the fabric to 1.8 mm and fine locks to
    // 1.2 mm. Strands around the moving mouth keep their original rows.
    const slot=mesh.material?.userData?.citizen?.slotName;
    const middle=slot==='mat_beard'?null:streetSheet(full,slot==='mat_hair' ? .0012 : .0018);
    const reduced=reducedSheet(full);
    if(reduced)changes.push({mesh,full,reduced,middle:middle??full});
  }
  return changes.length?switchDetail(master,changes,2,164,192,340,392):null;
}

function distanceDetail(master,rows,source,bodyHeight,enter,leave,order,audience){
  let skin;
  const changes=[];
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
    if(slot==='mat_skin'){
      skin=splitSkin(master,mesh,full,reduced,order,bodyHeight,enter,leave,audience);
      if(skin)continue;
    }
    changes.push({mesh,full,reduced});
  }
  const choose=switchDetail(master,changes,bodyHeight,enter,leave);
  if(!skin)return choose;
  return (x,y,z,camera,height)=>{
    choose(x,y,z,camera,height);
    skin(x,y,z,camera,height);
  };
}

function belowThreshold(matrices,j,x,y,z,m,bodyHeight,focal,pixels){
  const i=16*j;
  const depth=(x-matrices[i+12])*m[2]+(y-matrices[i+13])*m[6]+(z-matrices[i+14])*m[10];
  const scale=Math.hypot(matrices[i+4],matrices[i+5],matrices[i+6]);
  return depth>=scale*(bodyHeight+.25+focal*bodyHeight/pixels);
}

function switchDetail(master,changes,bodyHeight,enter,leave,streetEnter=0,streetLeave=0){
  const matrices=master.instanceMatrix.array;
  let level='full';
  return (x,y,z,camera,height)=>{
    if(!changes.length||!master.count)return;
    const m=camera.matrixWorldInverse.elements;
    const focal=.5*height*camera.projectionMatrix.elements[5];
    const far=level==='reduced'?leave:enter;
    const street=level==='full'?streetEnter:streetLeave;
    let next=focal>0&&camera.isPerspectiveCamera?'reduced':'full';
    for(let j=0;next!=='full'&&j<master.count;j++){
      if(next==='reduced'&&belowThreshold(matrices,j,x,y,z,m,bodyHeight,focal,far))continue;
      next=street&&belowThreshold(matrices,j,x,y,z,m,bodyHeight,focal,street)?'middle':'full';
    }
    if(next===level)return;
    level=next;
    for(const item of changes)item.mesh.geometry=item[level];
  };
}

// Keep the full shadow silhouette. Only noncasting skin can split.
// Seats have fixed indices. Street batches track the original shopper
// through their order array, which can change on each animation tick.
function splitSkin(master,mesh,full,reduced,order,bodyHeight,enter,leave,audience){
  const matrix=master.instanceMatrix,capacity=matrix.count;
  const seated=Array.isArray(audience)&&master.name.startsWith('citizens:theatre-seated_');
  if((!seated&&(!order||!master.name.startsWith('citizens:agora-')))||capacity<10||mesh===master||
     mesh.castShadow||mesh.instanceColor||mesh.instanceMatrix!==matrix||!mesh.parent||
     !full.attributes.aCitMotion||!full.attributes.aCitSkin)return;
  // At 60 px a sampled 20 mm deviation on the broadest seated body
  // spans about .9 px on axis. Restore early on approach and leave
  // six pixels of hysteresis when the visitor turns toward the stage.
  if(seated){enter=54;leave=60}
  const sources=[];
  for(const [name,a] of Object.entries(full.attributes)){
    if(a.isInstancedBufferAttribute){
      if(a.meshPerAttribute!==1||a.count!==capacity)return;
      sources.push([name,a]);
    }else if(a.data?.isInstancedInterleavedBuffer||name.startsWith('aCit'))return;
  }

  function buffers(base){
    const geometry=new BufferGeometry().setIndex(base.index);
    geometry.boundingSphere=base.boundingSphere;
    geometry.boundingBox=base.boundingBox;
    for(const [name,a] of Object.entries(base.attributes))geometry.setAttribute(name,a);
    const streams=[matrix.clone()];
    for(const [name,a] of sources){
      const attr=a.clone();
      geometry.setAttribute(name,attr);
      streams.push(attr);
    }
    return {geometry,streams};
  }
  const near=buffers(full),back=buffers(reduced);
  const other=new InstancedMesh(back.geometry,mesh.material,capacity);
  other.instanceMatrix=back.streams[0];
  other.name=master.name+':distant:mat_skin';carryRole(master,other);
  other.count=0;
  other.receiveShadow=mesh.receiveShadow;
  other.visible=mesh.visible;
  other.boundingSphere=mesh.boundingSphere;
  if(seated)audience.push(other);
  else other.userData.streetActors=true;
  other.userData.streamingSphere=master.userData.streamingSphere;
  other.userData.streetDetailMaxDist=mesh.userData.streetDetailMaxDist;
  mesh.parent.add(other);
  const source=[matrix,...sources.map(p=>p[1])];
  const distant=new Uint8Array(capacity);
  const versions=seated?source.map(()=>-1):null;
  let lastCount=-1;
  return (x,y,z,camera,height)=>{
    const focal=.5*height*camera.projectionMatrix.elements[5];
    const lens=camera.matrixWorldInverse.elements;
    let n=0,changed=!seated||master.count!==lastCount;
    for(let j=0;j<master.count;j++){
      // Repacking a street batch must not transfer lens hysteresis
      // from a shopper leaving the view to one stepping into it.
      const k=seated?j:order[j],pixels=distant[k]?leave:enter;
      const far=focal>0&&camera.isPerspectiveCamera&&
        belowThreshold(matrix.array,j,x,y,z,lens,bodyHeight,focal,pixels);
      if(Boolean(distant[k])!==far)changed=true;
      distant[k]=far?1:0;
      if(far)n++;
    }
    // Static seats can hold a split for hundreds of frames. Repack only
    // when membership, motion parameters or one of the dyes changes.
    if(seated){
      for(let i=0;i<source.length;i++){
        if(versions[i]!==source[i].version)changed=true;
        versions[i]=source[i].version;
      }
      if(!changed)return;
      lastCount=master.count;
    }
    other.count=0;
    mesh.count=master.count;
    if(n===master.count||n<5){
      mesh.instanceMatrix=matrix;
      mesh.geometry=n===master.count?reduced:full;
      return;
    }
    mesh.instanceMatrix=near.streams[0];
    mesh.geometry=near.geometry;
    mesh.count=0;
    other.boundingSphere=mesh.boundingSphere;
    for(let j=0;j<master.count;j++){
      const far=distant[seated?j:order[j]];
      const draw=far?back:near;
      const to=far?other.count++:mesh.count++;
      for(let a=0;a<source.length;a++)draw.streams[a].copyAt(to,source[a],j);
    }
    for(let a=0;a<source.length;a++){
      near.streams[a].needsUpdate=true;
      back.streams[a].needsUpdate=true;
    }
  };
}
