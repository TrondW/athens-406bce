// Split only the most expensive groves. Camera and shadow frusta can then
// reject a stand of trees without submitting the rest of its district.
// Keep the original streaming sphere for the distance and LOD decisions.
import {InstancedMesh,Matrix4,Vector3,Color,Frustum} from 'three/webgpu';

export function treeBatches(source,pad=2) {
  const geo=source.geometry;
  const triangles=(geo.index?.count??geo.attributes.position.count)/3;
  const {count,boundingSphere:parent}=source;
  if(source.userData.treeTier){
    filterStaticInstances(source,pad);
    return [source];
  }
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
// The GL scene hook includes off-screen casters on shadow updates.
// Also used for non-casting cliffs, architecture and static house parts.
// All variable attributes must be instanceMatrix or instanceColor.
const selections=new WeakMap();

export function filterStaticInstances(mesh,pad=2,includeShadows=false,maxDistance=Infinity) {
  if((mesh.castShadow&&!includeShadows)||!mesh.isInstancedMesh||selections.has(mesh))return;
  if(!mesh.boundingSphere)mesh.computeBoundingSphere();
  const {geometry,instanceMatrix,instanceColor,count}=mesh;
  if(!geometry.boundingSphere)geometry.computeBoundingSphere();
  const matrices=instanceMatrix.array.slice(), colors=instanceColor?.array.slice();
  const ids=Uint32Array.from({length:count},(_,i)=>i);
  const transform=new Matrix4(),frustum=new Frustum(),previous=new Matrix4();
  const tier=mesh.userData.treeTier;
  const eye=tier||Number.isFinite(maxDistance)?new Vector3():null,centre=eye&&new Vector3();
  // Use the untransformed root for the identifier, independent of batch
  // order and floating origin. Stagger adjacent switches over 15 metres.
  // Both trunk and crown have the same root but different bounding spheres.
  const switchAt=tier&&Float32Array.from({length:count},(_,i)=>{
    const x=matrices[16*i+12],z=matrices[16*i+14];
    const seed=Math.sin(x*12.9898+z*78.233)*43758.5453;
    return (118+15*(seed-Math.floor(seed)))**2;
  });
  const sunMatrix=new Matrix4(),sunFrustum=new Frustum(),previousSun=new Matrix4();
  let lastSystem,lastDepth,lastTerrain,hadShadow=false;
  const bounds=Array.from({length:count},(_,i)=>{
    const sphere=geometry.boundingSphere.clone().applyMatrix4(transform.fromArray(matrices,16*i));
    sphere.radius+=pad;
    return sphere;
  });
  mesh.userData.filteredTrees=true;
  const select=(camera,shadow,projection=camera.projectionMatrix,terrain=null)=>{
    const cast=!!(mesh.castShadow&&shadow);
    if(cast)sunMatrix.multiplyMatrices(shadow.projectionMatrix,shadow.matrixWorldInverse).multiply(mesh.matrixWorld);
    transform.multiplyMatrices(projection,camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    if(lastSystem===camera.coordinateSystem&&lastDepth===camera.reversedDepth&&previous.equals(transform)
      &&lastTerrain===terrain&&hadShadow===cast&&(!cast||previousSun.equals(sunMatrix)))return;
    lastTerrain=terrain;
    hadShadow=cast;
    if(cast){
      previousSun.copy(sunMatrix);
      sunFrustum.setFromProjectionMatrix(sunMatrix,shadow.coordinateSystem,shadow.reversedDepth);
    }
    previous.copy(transform);
    lastSystem=camera.coordinateSystem;
    lastDepth=camera.reversedDepth;
    frustum.setFromProjectionMatrix(transform,camera.coordinateSystem,camera.reversedDepth);
    // A citywide batch can have a kilometre-wide sphere. Cull individual
    // near details by their closest surface, in the same rebased frame as
    // the eye. Off-screen shadow casters still follow the light frustum.
    if(eye)eye.setFromMatrixPosition(camera.matrixWorld);
    const scale=Number.isFinite(maxDistance)?mesh.matrixWorld.getMaxScaleOnAxis():1;
    let visible=0, dirty=false;
    for(let i=0;i<count;i++){
      if(!(cast&&sunFrustum.intersectsSphere(bounds[i]))){
        if(tier){
          centre.fromArray(matrices,i*16+12).applyMatrix4(mesh.matrixWorld);
          const dx=centre.x-eye.x,dz=centre.z-eye.z;
          if((dx*dx+dz*dz<switchAt[i])!==(tier==='near'))continue;
        }
        if(Number.isFinite(maxDistance)&&centre.copy(bounds[i].center).applyMatrix4(mesh.matrixWorld).distanceToSquared(eye)>
          (maxDistance+scale*bounds[i].radius)**2)continue;
        if(!frustum.intersectsSphere(bounds[i])||terrain?.occluded(bounds[i],mesh.matrixWorld))continue;
      }
      if(ids[visible]!==i){
        ids[visible]=i;
        for(let k=0;k<16;k++)instanceMatrix.array[16*visible+k]=matrices[16*i+k];
        if(colors)for(let k=0;k<3;k++)instanceColor.array[3*visible+k]=colors[3*i+k];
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
  selections.set(mesh,select);
  mesh.onBeforeRender=(renderer,_scene,camera)=>{
    // WebGL uploads matrices while projecting the scene, before the mesh
    // callback. Calling select here would change count a frame too early.
    if(!renderer?.isWebGLRenderer)select(camera,null);
  };
}

export function selectForGL(mesh,camera,shadow,projection,terrain){
  selections.get(mesh)?.(camera,shadow,projection,terrain);
}
