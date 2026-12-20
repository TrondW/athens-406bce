import {BufferAttribute,BufferGeometry} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

// Preserve authored sharing only. A welded edge can blend adjacent
// faces, texture seams or the sides of a carved flute. Reflections and
// missing normals need independent corners for flat normal generation.
export function copyMonumentPart(source,det){
  const {index,attributes}=source;
  if(!index)return source.clone();
  const count=attributes.position.count;
  if(det<0||!attributes.normal||index.count<=count||
     Object.values(attributes).some(a=>a.isInterleavedBufferAttribute))return source.toNonIndexed();
  // Expanding the original index also removed unused points. Keep that
  // behaviour for cuts with spare vertices outside the actual bounds.
  const used=new Uint8Array(count);
  for(const id of index.array)used[id]=1;
  if(!used.includes(0))return source.clone();
  const remap=new Uint32Array(count);
  let kept=0;
  for(let i=0;i<count;i++)if(used[i])remap[i]=kept++;
  const g=new BufferGeometry();
  for(const [key,a] of Object.entries(attributes)){
    const stride=a.itemSize,arr=new a.array.constructor(stride*kept);
    for(let i=0;i<count;i++)if(used[i]){
      for(let k=0;k<stride;k++)arr[remap[i]*stride+k]=a.array[i*stride+k];
    }
    g.setAttribute(key,new BufferAttribute(arr,stride,a.normalized));
  }
  g.setIndex(new BufferAttribute(index.array.map(i=>remap[i]),1));
  return g;
}

// Inputs are disposable, already transformed copies. Fill a single typed
// index so carved and plain parts can share a draw without first expanding
// every indexed triangle into three independent copies of its attributes.
export function mergeMonumentParts(parts){
  if(!parts.some(g=>g.index))return mergeGeometries(parts,false);
  let vertices=0,corners=0;
  for(const g of parts){
    vertices+=g.attributes.position.count;
    corners+=g.index?.count??g.attributes.position.count;
  }
  const stride=Object.values(parts[0].attributes).reduce((n,a)=>n+a.itemSize*a.array.BYTES_PER_ELEMENT,0);
  if((corners-vertices)*stride<=corners*(vertices<=65535?2:4)){
    return mergeGeometries(parts.map(g=>g.index?g.toNonIndexed():g),false);
  }
  const indices=vertices<=65535?new Uint16Array(corners):new Uint32Array(corners);
  let cursor=0,base=0;
  for(const g of parts){
    const count=g.attributes.position.count;
    if(g.index){
      for(const i of g.index.array)indices[cursor++]=base+i;
      g.setIndex(null);
    }else for(let i=0;i<count;i++)indices[cursor++]=base+i;
    base+=count;
  }
  const merged=mergeGeometries(parts,false);
  merged?.setIndex(new BufferAttribute(indices,1));
  return merged;
}
