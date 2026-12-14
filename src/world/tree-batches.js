// Split only the most expensive groves. Camera and shadow frusta can then
// reject a stand of trees without submitting the rest of its district.
// Keep the original streaming sphere for the distance and LOD decisions.
import {InstancedMesh,Matrix4,Vector3,Color,Frustum} from 'three/webgpu';

export function treeBatches(source,pad=2) {
  const geo=source.geometry;
  const triangles=(geo.index?.count??geo.attributes.position.count)/3;
  const {count,boundingSphere:parent}=source;
  if(!source.castShadow&&count>=4&&count*triangles>=20000&&parent?.radius>32) {
    filterStaticInstances(source,pad);
    return [source];
  }
  if(count<4||count*triangles<105000||!parent||parent.radius<48)return [source];
  const matrix=new Matrix4(), color=new Color();
  const rows=Array.from({length:count},(_,i)=>{
    source.getMatrixAt(i,matrix);
    return {i,pos:new Vector3().setFromMatrixPosition(matrix)};
  });
  const batches=[];
  function divide(items,depth) {
    const bounds=['x','z'].map(axis=>{
      let lo=Infinity,hi=-Infinity;
      for(const {pos} of items){lo=Math.min(lo,pos[axis]);hi=Math.max(hi,pos[axis]);}
      return hi-lo;
    });
    const axis=bounds[0]>bounds[1]?'x':'z';
    if(depth<3&&items.length>=4&&items.length*triangles>92000&&Math.max(...bounds)>72) {
      items.sort((a,b)=>a.pos[axis]-b.pos[axis]||a.i-b.i);
      const mid=items.length>>1;
      divide(items.slice(0,mid),depth+1);
      divide(items.slice(mid),depth+1);
      return;
    }
    if(!depth){batches.push(source);return;}
    const mesh=new InstancedMesh(geo,source.material,items.length);
    mesh.name=source.name+'-stand'+batches.length;
    mesh.castShadow=source.castShadow;
    mesh.receiveShadow=source.receiveShadow;
    mesh.userData={...source.userData,streamingSphere:parent};
    for(const [j,{i}] of items.entries()){
      source.getMatrixAt(i,matrix);
      mesh.setMatrixAt(j,matrix);
      if(source.instanceColor){source.getColorAt(i,color);mesh.setColorAt(j,color);}
    }
    mesh.computeBoundingBox();
    mesh.computeBoundingSphere();
    mesh.boundingSphere.radius+=pad;
    batches.push(mesh);
  }
  divide(rows,0);
  return batches;
}


// Non-casting groves need only the trees within the current view. Keep a
// fixed-capacity buffer and a source copy. Build the visible prefix just
// before drawing, when all transforms (including rebasing) are current.
// Never compact a caster. An unseen tree may cast a visible shadow.
// Also used for non-casting cliffs, architecture and static house parts.
// All variable attributes must be instanceMatrix or instanceColor.
export function filterStaticInstances(mesh,pad=2) {
  if(mesh.castShadow||!mesh.isInstancedMesh||mesh.userData.filteredTrees)return;
  if(!mesh.boundingSphere)mesh.computeBoundingSphere();
  const {geometry,instanceMatrix,instanceColor,count}=mesh;
  if(!geometry.boundingSphere)geometry.computeBoundingSphere();
  const matrices=instanceMatrix.array.slice(), colors=instanceColor?.array.slice();
  const ids=Uint32Array.from({length:count},(_,i)=>i);
  const transform=new Matrix4(),frustum=new Frustum(),previous=new Matrix4();
  let lastSystem,lastDepth;
  const bounds=Array.from({length:count},(_,i)=>{
    const sphere=geometry.boundingSphere.clone().applyMatrix4(transform.fromArray(matrices,16*i));
    sphere.radius+=pad;
    return sphere;
  });
  mesh.userData.filteredTrees=true;
  mesh.onBeforeRender=(_renderer,_scene,camera)=>{
    transform.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    if(lastSystem===camera.coordinateSystem&&lastDepth===camera.reversedDepth&&previous.equals(transform))return;
    previous.copy(transform);
    lastSystem=camera.coordinateSystem;
    lastDepth=camera.reversedDepth;
    frustum.setFromProjectionMatrix(transform,camera.coordinateSystem,camera.reversedDepth);
    let visible=0, dirty=false;
    for(let i=0;i<count;i++){
      if(!frustum.intersectsSphere(bounds[i]))continue;
      if(ids[visible]!==i){
        ids[visible]=i;
        instanceMatrix.array.set(matrices.subarray(16*i,16*i+16),16*visible);
        if(colors)instanceColor.array.set(colors.subarray(3*i,3*i+3),3*visible);
        dirty=true;
      }
      visible++;
    }
    mesh.count=visible;
    if(dirty){
      instanceMatrix.needsUpdate=true;
      if(colors)instanceColor.needsUpdate=true;
    }
  };
}
