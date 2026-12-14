// Interpretive metopes. Reuse the project's statuary with short depth and
// varied poses, without implying that lost individual scenes are known.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

export function readFigures(bytes){
  const b=new DataView(bytes.buffer,bytes.byteOffset,bytes.byteLength);
  if(b.getUint32(0)!==0x4d455431)throw Error('Unrecognised reliefs');
  let start=4;
  const figures=[];
  for(let k=0;k<6;k++){
    const n=b.getUint32(start,true),t=b.getUint32(start+4,true);
    start+=8;
    if(!n||!t||n>65535||start+12*n+6*t>bytes.byteLength)throw Error('Invalid carving');
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.BufferAttribute(new Float32Array(bytes.buffer.slice(bytes.byteOffset+start,bytes.byteOffset+start+12*n)),3));
    start+=12*n;
    g.setIndex(new T.BufferAttribute(new Uint16Array(bytes.buffer.slice(bytes.byteOffset+start,bytes.byteOffset+start+t*6)),1));
    start+=6*t;
    figures.push(g);
  }
  if(start!==bytes.byteLength)throw Error('Extra relief bytes');
  return figures;
}

export async function loadReliefs(){
  try{
    const r=await fetch(new URL('../data/parthenon-relief.bin',import.meta.url));
    if(!r.ok)throw Error('HTTP '+r.status);
    return readFigures(new Uint8Array(await r.arrayBuffer()));
  }catch(error){
    console.warn('Parthenon using plain reliefs',error);
    return null;
  }
}

const pairs=[[0,1],[1,0],[3,2],[0,5],[2,4],[0,0],[1,3],[4,2],[5,1],[4,3],[2,0],[3,4]];
export function reliefStrip(figures,slots,width,height,marble){
  const matrix=new T.Matrix4();
  const strips=new Map();
  for(let i=0;i<slots.count;i++){
    slots.getMatrixAt(i,matrix);
    const axis=Math.abs(matrix.elements[10])>.5?'z':'x';
    const face=matrix.elements[axis==='z'?14:12];
    const key=axis+Math.sign(face);
    if(!strips.has(key))strips.set(key,{axis,face,carvings:[]});
    const {carvings}=strips.get(key);
    const pair=pairs[((i>>1)*7+(i%2)*3+Math.floor(i/12))%pairs.length];
    for(const [j,id] of pair.entries()){
      const g=figures[id].clone();
      const side=j?1:-1;
      g.rotateY(-side*(id===5?1.45:.49+.21*Math.sin(i+j)));
      g.rotateZ(side*(id===0?.22:.076)*Math.cos(i*2+j));
      g.computeBoundingBox();
      const size=g.boundingBox.getSize(new T.Vector3());
      const h=height*[.93,.8,.71,.95,.94,.55][id];
      const w=Math.min(.48*width,size.x*h/size.y*1.08);
      g.center();
      g.scale(w/size.x,h/size.y,.245/size.z);
      g.translate(side*.223*width,(-.48*height+h/2),.043);
      g.applyMatrix4(matrix);
      carvings.push(g);
    }
  }
  const group=new T.Group();
  group.name='Parthenon:stone-reliefs';
  for(const {axis,face,carvings} of strips.values()){
    const geometry=mergeGeometries(carvings);
    geometry.computeVertexNormals();
    const strip=new T.Mesh(geometry,marble);
    strip.name='Parthenon:relief-'+axis+(face>0?'+':'-');
    strip.userData={noMerge:true,axis,face};
    strip.castShadow=strip.receiveShadow=true;
    group.add(strip);
  }
  return group;
}
