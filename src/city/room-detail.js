// Furniture in two levels. One mesh holds both forms of a corner of a room, the
// full one first and the light one after it, and each draw picks its range: full
// within a few steps, light beyond, nothing where only walls can be in between.
// The sun's shadow map always takes the light form. No update, no extra draw.
import {BufferGeometry,BufferAttribute,Vector3} from 'three';

const at=new Vector3(),eye=new Vector3();
export const FULL=6,REACH=26;
export const cellOf=(x,z,size=4)=>Math.floor(x/size)+','+Math.floor(z/size);

// a and b have the same attributes; both may be indexed or not.
export function bothLevels(a,b){
  const g=new BufferGeometry(),n=a.attributes.position.count;
  for(const [k,p] of Object.entries(a.attributes)){
    const q=b.attributes[k],list=new p.array.constructor(p.array.length+q.array.length);
    list.set(p.array);list.set(q.array,p.array.length);g.setAttribute(k,new BufferAttribute(list,p.itemSize,p.normalized));
  }
  const all=x=>x.index?.array??Uint32Array.from({length:x.attributes.position.count},(_,i)=>i),i=all(a),j=all(b),index=new Uint32Array(i.length+j.length);
  index.set(i);for(let k=0;k<j.length;k++)index[i.length+k]=j[k]+n;
  g.setIndex(new BufferAttribute(index,1));g.computeBoundingSphere();g.computeBoundingBox();
  g.userData.levels=[i.length,j.length];return g;
}
export function twoLevels(mesh,near,far,{full=FULL,reach=REACH}={}){
  const g=mesh.geometry=bothLevels(near,far),[a,b]=g.userData.levels;
  g.setDrawRange(0,a);
  mesh.onBeforeRender=(renderer,scene,camera)=>{
    const s=g.boundingSphere,d=at.copy(s.center).applyMatrix4(mesh.matrixWorld).distanceTo(eye.setFromMatrixPosition(camera.matrixWorld));
    if(d>reach+s.radius)g.setDrawRange(0,0);else if(d<full+s.radius*.5)g.setDrawRange(0,a);else g.setDrawRange(a,b);
  };
  mesh.onBeforeShadow=()=>g.setDrawRange(a,b);
  mesh.userData.noMerge=true;mesh.userData.levels=true;
  return mesh;
}
