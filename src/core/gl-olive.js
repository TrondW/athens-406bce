import {Box3,BufferAttribute,Sphere,Vector3} from 'three';

// Preserve every triangle but order the street olive's limbs from the high
// far side down toward the stalls. A grazing view can then use a shorter
// index range. Wind, shadow depth and the original index buffer stay intact.
export function branchIndex(mesh){
  const {index,attributes:{position}}=mesh.geometry;
  const box=new Box3(),q=new Vector3(),parts=[];
  const X=Math.cos(mesh.rotation.y)*mesh.scale.x,Z=Math.sin(mesh.rotation.y)*mesh.scale.z;
  let start=0;
  for(const end of mesh.userData.branchEnds){
    box.makeEmpty();
    for(let i=start;i<end;i++)box.expandByPoint(q.fromBufferAttribute(position,index.getX(i)));
    const bound=box.getBoundingSphere(new Sphere());
    bound.radius+=mesh.userData.branchTravel;
    const {x,y,z}=bound.center;
    parts.push({start,end,bound,order:X*x+Z*z-y*mesh.scale.y});
    start=end;
  }
  const sorted=new index.array.constructor(index.count);
  start=0;
  for(const p of parts.sort((a,b)=>a.order-b.order)){
    const span=index.array.subarray(p.start,p.end);
    sorted.set(span,start);
    p.start=start;
    start+=span.length;
    p.end=start;
  }
  return {sections:parts,index:new BufferAttribute(sorted,1)};
}
