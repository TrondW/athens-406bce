// A stand-in for the sun's map only. One texel there is five centimetres wide,
// so corners may move to the nearest point of a grid finer than that. Faces
// that shrink to a line, and those lying double, disappear.
import {BufferAttribute,BufferGeometry} from 'three';

export function shadeForm(g,cell=.04){
  const p=g.attributes.position,ix=g.index?.array,n=ix?ix.length:p.count,points=new Map(),at=[],seen=new Set(),out=[];
  const point=i=>{
    const x=Math.round(p.getX(i)/cell),y=Math.round(p.getY(i)/cell),z=Math.round(p.getZ(i)/cell),k=x+','+y+','+z;
    let q=points.get(k);
    // The first corner found in a cell stands for all, true to the surface.
    if(q===undefined){points.set(k,q=at.length/3);at.push(p.getX(i),p.getY(i),p.getZ(i))}
    return q;
  };
  for(let i=0;i<n;i+=3){
    const a=point(ix?ix[i]:i),b=point(ix?ix[i+1]:i+1),c=point(ix?ix[i+2]:i+2);
    if(a===b||b===c||a===c)continue;
    const [r,s,t]=[a,b,c].sort((u,v)=>u-v),k=(r*65536+s)*65536+t;
    // Both sides count in the sun's map, so a face and its back are one.
    if(points.size<32768&&seen.has(k))continue;seen.add(k);out.push(a,b,c);
  }
  const far=new BufferGeometry(),corners=new Float32Array(3*out.length);
  for(let i=0;i<out.length;i++)for(let k=0;k<3;k++)corners[3*i+k]=at[3*out[i]+k];
  far.setAttribute('position',new BufferAttribute(corners,3));
  return far;
}

// Gives a BatchedMesh without index lighter shapes for the sun. Call with each
// shape as it is added, then `draw` after the batch has listed what to draw.
export function shadeBatch(batch){
  const light=new Map();
  return {light,
    add(id,g){
      const far=shadeForm(g),n=far.attributes.position.count,full=g.index?.count??g.attributes.position.count;
      if(n&&n<full*.75){
        for(const [name,a] of Object.entries(g.attributes))if(name!=='position')far.setAttribute(name,new BufferAttribute(new a.array.constructor(n*a.itemSize),a.itemSize,a.normalized));
        try{light.set(id,batch.addGeometry(far,n))}catch{/* The batch is full: the shape throws its own shadow. */}
      }
      far.dispose();
    },
    draw(){
      const {_multiDrawStarts:starts,_multiDrawCounts:counts,_instanceInfo:items,_geometryInfo:shapes}=batch,list=batch._indirectTexture.image.data;
      for(let i=0;i<batch._multiDrawCount;i++){
        const id=light.get(items[list[i]].geometryIndex);if(id===undefined)continue;
        starts[i]=shapes[id].start;counts[i]=shapes[id].count;
      }
    },
  };
}
