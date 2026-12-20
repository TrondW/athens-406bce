import {BufferAttribute,BufferGeometry,DynamicDrawUsage} from 'three';
import {fixedFittings} from './gl-sections.js';

// Some summit materials include details on both pediments, or a sliver
// of the next court at the beginning and end of one large strip. Cutting
// just the ends of the draw leaves tens of thousands of hidden faces in
// between. Keep the vertex buffers and face order. Compact only an index.
export function sparseRuns(mesh,parts){
  const source=mesh.geometry;
  if(!parts?.length||!parts[0].box||!parts[0].bound||parts.length<48||
     (!parts.eyeIndex&&!fixedFittings(mesh)&&mesh.parent?.name!=='athens-road-moss-verges'&&
      !/^(?:Parthenon:(?:dressed|gold|roof)|monuments-zone:acropolis-[\w-]+:(?:slab-)?m\d+)$/.test(mesh.name)))return;
  const index=(parts.eyeIndex??source.index)?.array,capacity=index?.length??source.attributes.position.count;
  const slots=new Uint32Array(parts.length);
  const chunks=index&&parts.map(p=>index.subarray(p.start,p.end));
  let draw,ids,valid=0;
  function create(){
    const geometry=new BufferGeometry();
    for(const [name,a] of Object.entries(source.attributes))geometry.setAttribute(name,a);
    geometry.boundingSphere=source.boundingSphere;
    geometry.boundingBox=source.boundingBox;
    ids=new BufferAttribute(new Uint32Array(capacity),1).setUsage(DynamicDrawUsage);
    geometry.setIndex(ids);
    draw={mesh,source,geometry};
    source.addEventListener('dispose',()=>geometry.dispose());
  }
  return function select(first,last,inView,view,world,filter){
    const span=parts[last].end-parts[first].start;
    if(span<36000)return;
    let n=0,count=0,kept=0;
    for(let i=first;i<=last;i++){
      const p=parts[i];
      if(i!==first&&i!==last&&!inView(p,view,world,filter))continue;
      if(n<valid&&slots[n]!==i)valid=n;
      slots[n++]=i;
      count+=p.end-p.start;
      if(n<=valid)kept=count;
    }
    // Repacking a few carved edges costs more than a contiguous draw.
    // Preserve any unchanged prefix of the last upload, even across a
    // light update or a frame that uses the normal, contiguous range.
    if(span-count<Math.max(24000,span*.2))return;
    if(!draw)create();
    if(valid<n){
      let at=kept;
      for(let i=valid;i<n;i++){
        const part=parts[slots[i]];
        if(chunks)ids.array.set(chunks[slots[i]],at);
        else for(let j=part.start;j<part.end;j++)ids.array[at+j-part.start]=j;
        at+=part.end-part.start;
      }
      // If the last draw was cancelled, its prefix may still be pending.
      const begin=Math.min(kept,ids.updateRanges[0]?.start??kept);
      ids.clearUpdateRanges();
      ids.addUpdateRange(begin,count-begin);
      ids.needsUpdate=true;
    }
    valid=n;
    draw.geometry.setDrawRange(0,count);
    return draw;
  };
}
