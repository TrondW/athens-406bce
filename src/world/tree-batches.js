// Split only the most expensive groves. Camera and shadow frusta can then
// reject a stand of trees without submitting the rest of its district.
// Keep the original streaming sphere for the distance and LOD decisions.
import {InstancedMesh,Matrix4,Vector3,Color,Frustum,StreamDrawUsage} from 'three/webgpu';

export function treeBatches(source,pad=2,placements) {
  const geo=source.geometry;
  const triangles=(geo.index?.count??geo.attributes.position.count)/3;
  const {count,boundingSphere:parent}=source;
  if(source.userData.treeTier||source.userData.shrubTier){
    const reach=source.userData.shrubTier?source.userData.streetDetailMaxDist:Infinity;
    const shadow=source.userData.treeTier==='near'&&source.castShadow;
    filterStaticInstances(source,pad,shadow,reach,shadow,placements);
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

// Dynamic groups can supply their own packing step before Three uploads
// the instance attributes. They must not use a static placement snapshot.
export function registerGLSelection(mesh,select){
  mesh.userData.filteredTrees=true;
  selections.set(mesh,select);
}

// Only use this on opaque static batches with no custom shadow callbacks.
export function filterStaticCasters(mesh,pad=2) {
  if(['onBeforeRender','onBeforeShadow','onAfterShadow'].some(key=>Object.hasOwn(mesh,key)))return;
  filterStaticInstances(mesh,pad,true,Infinity,true);
}

// A reflected view, a shadow pass and the eye can pack the same buffer
// before it reaches the GPU. Cover pending writes too, including ones
// past the current draw count that could become visible on the next turn.
function uploadSpan(attribute,first,end){
  let lo=first*attribute.itemSize,hi=end*attribute.itemSize;
  for(const {start,count} of attribute.updateRanges){
    lo=Math.min(lo,start);
    hi=Math.max(hi,start+count);
  }
  attribute.clearUpdateRanges();
  attribute.addUpdateRange(lo,hi-lo);
  attribute.needsUpdate=true;
}

export function filterStaticInstances(mesh,pad=2,includeShadows=false,maxDistance=Infinity,prefix=false,placements) {
  const prefixCasters=prefix===true;
  if((mesh.castShadow&&!includeShadows)||!mesh.isInstancedMesh||selections.has(mesh))return;
  if(!mesh.boundingSphere)mesh.computeBoundingSphere();
  const {geometry,instanceMatrix,instanceColor,count}=mesh;
  // Placements are fixed, but these visibility buffers change on turns.
  instanceMatrix.setUsage(StreamDrawUsage);
  instanceColor?.setUsage(StreamDrawUsage);
  if(!geometry.boundingSphere)geometry.computeBoundingSphere();
  const matrices=instanceMatrix.array.slice(), colors=instanceColor?.array.slice();
  const ids=Uint32Array.from({length:count},(_,i)=>i);
  const transform=new Matrix4(),frustum=new Frustum(),previous=new Matrix4();
  const shrub=mesh.userData.shrubTier;
  const tier=mesh.userData.treeTier??shrub?.role;
  const nearCaster=tier==='near'&&!shrub&&prefixCasters;
  // Match the transition to the skyline map. A tighter root limit
  // left broadleaves and cypresses unshadowed within the street map.
  const casterReach2=72*72;
  const eye=tier||Number.isFinite(maxDistance)?new Vector3():null,centre=eye&&new Vector3();
  // Use the untransformed root for the identifier, independent of batch
  // order and floating origin. Stagger adjacent switches along a verge.
  // Both trunk and crown have the same root but different bounding spheres.
  const switchAt=tier&&Float32Array.from({length:count},(_,i)=>{
    const x=matrices[16*i+12],z=matrices[16*i+14];
    const seed=Math.sin(x*12.9898+z*78.233)*43758.5453;
    const random=seed-Math.floor(seed);
    // Small garden olives have a much narrower crown. Switch both halves
    // together, still beyond the full shadow reach of the street camera.
    return (shrub?32+9*random:(placements?.[i].detailReach??118)+15*random)**2;
  });
  const sunMatrix=new Matrix4(),sunFrustum=new Frustum(),previousSun=new Matrix4();
  let lastSystem,lastDepth,lastTerrain,lastRevision,lastReady,hadShadow=false;
  // Residential planting is separated in increasing X order. On a
  // translated city root, narrow the finite-distance test to one strip
  // of that sorted source. Keep the full scan for casters and rotations.
  let ordered=mesh.userData.sortedByX&&!includeShadows&&Number.isFinite(maxDistance),xPad=0;
  // Terrace X/Z coordinates are fractions of a house, Y is already in
  // metres. Scaling the template sphere by the largest axis turns a
  // 7.6 m foundation into a sphere up to a whole block across. Transform
  // the eight box corners once, including the offset below the doorstep.
  const terraces=prefixCasters&&mesh.name.startsWith('neighborhoods:stepped-terraces:')&&
    !geometry.morphAttributes.position&&!mesh.material.displacementMap&&!mesh.material.positionNode;
  const plots=terraces?[]:null;
  if(plots&&!geometry.boundingBox)geometry.computeBoundingBox();
  const bounds=Array.from({length:count},(_,i)=>{
    transform.fromArray(matrices,16*i);
    const sphere=geometry.boundingSphere.clone();
    if(plots){
      const box=geometry.boundingBox.clone().applyMatrix4(transform).expandByScalar(pad);
      plots.push(box);
      box.getBoundingSphere(sphere);
    }else{
      sphere.applyMatrix4(transform);
      sphere.radius+=pad;
    }
    if(ordered){
      const x=matrices[16*i+12];
      if(i&&x<matrices[16*i-4])ordered=false;
      xPad=Math.max(xPad,Math.abs(sphere.center.x-x)+sphere.radius);
    }
    return sphere;
  });
  function lowerBound(x){
    let lo=0,hi=count;
    while(lo<hi){
      const mid=(lo+hi)>>1;
      if(matrices[mid*16+12]<x)lo=mid+1;else hi=mid;
    }
    return lo;
  }
  // A street view can contain several hillsides, while the depth map
  // only covers the nearest street. The GPU uploads these transforms
  // once, before either draw. For foliage pack light-visible placements
  // first. Inside a colonnade the smaller set is the one the eye sees.
  const eyeFirst=prefix==='eye'&&!tier&&!Number.isFinite(maxDistance)&&
    !Object.hasOwn(mesh,'onBeforeRender')&&!Object.hasOwn(mesh,'onAfterRender');
  const deferred=prefixCasters||eyeFirst?new Uint32Array(count):null;
  let light=null,head=0,total=count;
  if(prefixCasters){
    mesh.onBeforeShadow=(renderer,_mesh,_eye,camera)=>{
      if(renderer.isWebGLRenderer&&camera===light)mesh.count=head;
    };
    mesh.onAfterShadow=(renderer,_mesh,_eye,camera)=>{
      if(renderer.isWebGLRenderer&&camera===light)mesh.count=total;
    };
  }
  const select=(camera,shadow,projection=camera.projectionMatrix,terrain=null)=>{
    const cast=!!(mesh.castShadow&&shadow);
    if(cast)sunMatrix.multiplyMatrices(shadow.projectionMatrix,shadow.matrixWorldInverse).multiply(mesh.matrixWorld);
    transform.multiplyMatrices(projection,camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    const ready=shrub?.ready??true;
    if(lastReady===ready&&lastSystem===camera.coordinateSystem&&lastDepth===camera.reversedDepth&&previous.equals(transform)
      &&lastTerrain===terrain&&lastRevision===terrain?.revision&&hadShadow===cast&&(!cast||previousSun.equals(sunMatrix)))return eyeFirst?head:undefined;
    lastTerrain=terrain;
    lastRevision=terrain?.revision;
    lastReady=ready;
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
    let visible=0, first=count, end=0, pending=0;
    function append(i){
      if(ids[visible]!==i){
        ids[visible]=i;
        for(let k=0;k<16;k++)instanceMatrix.array[16*visible+k]=matrices[16*i+k];
        if(colors)for(let k=0;k<3;k++)instanceColor.array[3*visible+k]=colors[3*i+k];
        if(visible<first)first=visible;
        end=visible+1;
      }
      visible++;
    }
    let start=0,stop=count;
    const world=mesh.matrixWorld.elements;
    if(ordered&&scale===1&&world[0]===1&&world[4]===0&&world[8]===0){
      const x=eye.x-world[12],reach=maxDistance+xPad+.001;
      start=lowerBound(x-reach);
      stop=lowerBound(x+reach);
    }
    for(let i=start;i<stop;i++){
      // The shadow and colour passes share one upload. Apply the root
      // switch before accepting offscreen casters so a distant grove can
      // never also draw its high-detail twin. Include a tree's full
      // height above the eye in the short-range shadow allowance.
      let shadowCandidate=cast;
      if(tier&&ready){
        centre.fromArray(matrices,i*16+12).applyMatrix4(mesh.matrixWorld);
        const dx=centre.x-eye.x,dz=centre.z-eye.z,dy=shrub?centre.y-eye.y:0;
        const d2=dx*dx+dz*dz+dy*dy;
        if((d2<switchAt[i])!==(tier==='near'))continue;
        if(nearCaster&&d2+(centre.y-eye.y)**2>casterReach2)shadowCandidate=false;
      }
      if(eyeFirst&&cast){
        if(frustum.intersectsSphere(bounds[i])&&!terrain?.occluded(bounds[i],mesh.matrixWorld))append(i);
        else if(sunFrustum.intersectsSphere(bounds[i]))deferred[pending++]=i;
        continue;
      }
      const plot=plots?.[i];
      if(!(shadowCandidate&&(plot?sunFrustum.intersectsBox(plot):sunFrustum.intersectsSphere(bounds[i])))){
        if(Number.isFinite(maxDistance)&&centre.copy(bounds[i].center).applyMatrix4(mesh.matrixWorld).distanceToSquared(eye)>
          (maxDistance+scale*bounds[i].radius)**2)continue;
        if(!(plot?frustum.intersectsBox(plot):frustum.intersectsSphere(bounds[i]))||
          terrain?.occluded(bounds[i],mesh.matrixWorld)||
          (plot&&terrain?.occludedBox?.(plot,mesh.matrixWorld)))continue;
        if(deferred&&cast){deferred[pending++]=i;continue}
      }
      append(i);
    }
    if(deferred){
      light=cast?shadow:null;
      head=visible;
      for(let i=0;i<pending;i++)append(deferred[i]);
      total=visible;
    }
    mesh.count=visible;
    if(first<end){
      uploadSpan(instanceMatrix,first,end);
      if(colors)uploadSpan(instanceColor,first,end);
    }
    if(eyeFirst)return head;
  };
  registerGLSelection(mesh,select);
  mesh.onBeforeRender=(renderer,_scene,camera)=>{
    // WebGL uploads matrices while projecting the scene, before the mesh
    // callback. Calling select here would change count a frame too early.
    if(!renderer?.isWebGLRenderer)select(camera,null);
    else if(eyeFirst)mesh.count=head;
  };
  if(eyeFirst)mesh.onAfterRender=renderer=>{
    if(renderer?.isWebGLRenderer)mesh.count=total;
  };
}

export function selectForGL(mesh,camera,shadow,projection,terrain){
  return selections.get(mesh)?.(camera,shadow,projection,terrain);
}
