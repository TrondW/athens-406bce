// Split only the most expensive groves. Camera and shadow frusta can then
// reject a stand of trees without submitting the rest of its district.
// Keep the original streaming sphere for the distance and LOD decisions.
import {gridCells,gridFlags} from '../core/view-grid.js';
import {roleOf} from '../core/roles.js';
import {sight} from '../core/sight.js';
import {SWAY} from '../core/steady-view.js';
import {viewPlanes} from '../core/view-planes.js';
import {groundPlant,rooted} from './solid-ground.js';
import {InstancedBufferAttribute,InstancedMesh,Matrix4,Vector3,Color,Frustum,Sphere,StreamDrawUsage} from 'three/webgpu';

export function treeBatches(source,pad=2,placements) {
  if(groundPlant(source))rooted(source);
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
const selections=new WeakMap(),limit={};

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

// The full list of placements behind a compacted mesh, for anyone who has to
// know where things stand and not only what is in view.
export const allPlacements=new WeakMap();
export function filterStaticInstances(mesh,pad=2,includeShadows=false,maxDistance=Infinity,prefix=false,placements) {
  const prefixCasters=prefix===true;
  if((mesh.castShadow&&!includeShadows)||!mesh.isInstancedMesh||selections.has(mesh))return;
  // Before the list is copied: no grass or herb stands in a slab or a step.
  if(groundPlant(mesh))rooted(mesh);
  if(!mesh.boundingSphere)mesh.computeBoundingSphere();
  const {geometry,instanceMatrix,instanceColor,count}=mesh;
  // Placements are fixed, but these visibility buffers change on turns.
  instanceMatrix.setUsage(StreamDrawUsage);
  instanceColor?.setUsage(StreamDrawUsage);
  if(!geometry.boundingSphere)geometry.computeBoundingSphere();
  const matrices=instanceMatrix.array.slice(), colors=instanceColor?.array.slice();
  allPlacements.set(mesh,{matrices,count});
  const ids=Uint32Array.from({length:count},(_,i)=>i);
  const transform=new Matrix4(),frustum=new Frustum(),previous=new Matrix4();
  const shrub=mesh.userData.shrubTier;
  const tier=mesh.userData.treeTier??shrub?.role;
  const nearCaster=tier==='near'&&!shrub&&prefixCasters;
  // Match the transition to the skyline map. A tighter root limit
  // left broadleaves and cypresses unshadowed within the street map.
  const casterReach2=60*60;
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
    return (shrub?32+9*random:(placements?.[i].detailReach??82)+(placements?.[i].detailSpread??15)*random)**2;
  });
  // The outer edge of a middle tier: where the next one takes over.
  const endAt=tier&&placements?.[0]?.detailUntil&&Float32Array.from({length:count},(_,i)=>{
    const seed=Math.sin(matrices[16*i+12]*12.9898+matrices[16*i+14]*78.233)*43758.5453;
    return (placements[i].detailUntil+placements[i].detailEnding*(seed-Math.floor(seed)))**2;
  });
  // The near and the far form of a tree may be chosen from places SWAY apart
  // (view-rounds.js). Rather both of them for a step than neither.
  const overlap=(list,by)=>list&&Float32Array.from(list,d=>(Math.sqrt(d)+by)**2);
  let wideSwitch=null,wideEnd=null;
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
  const terraces=prefixCasters&&roleOf(mesh).part==='terrace'&&
    !geometry.morphAttributes.position&&!mesh.material.displacementMap&&!mesh.material.positionNode;
  const plots=terraces?[]:null;
  if(plots&&!geometry.boundingBox)geometry.computeBoundingBox();
  // One flat list of spheres. A walk tests thousands in each frame.
  const balls=new Float64Array(4*count),sphere=new Sphere();
  for(let i=0;i<count;i++){
    transform.fromArray(matrices,16*i);
    sphere.copy(geometry.boundingSphere);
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
    balls.set([sphere.center.x,sphere.center.y,sphere.center.z,sphere.radius],4*i);
  }
  const ball=i=>{sphere.center.fromArray(balls,4*i);sphere.radius=balls[4*i+3];return sphere};
  const cells=count>=48?gridCells(balls):null,hidden=sight(count);
  // Neighbours in the list mostly share a cell. The last copy of each such run.
  const runEnd=cells&&new Uint32Array(count);
  if(cells)for(let i=count-1;i>=0;i--)runEnd[i]=i<count-1&&cells[i]===cells[i+1]?runEnd[i+1]:i;
  const eyePlanes=new Float64Array(24),sunPlanes=new Float64Array(24);
  // Frustum.intersectsSphere, on the flat lists.
  function inside(planes,i){
    const x=balls[4*i],y=balls[4*i+1],z=balls[4*i+2],r=-balls[4*i+3];
    for(let k=0;k<24;k+=4)if(planes[k]*x+planes[k+1]*y+planes[k+2]*z+planes[k+3]<r)return false;
    return true;
  }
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
  // A reflection sees other copies than the eye. It packs lists of its own, or
  // each of the two would undo the other's work, and send it to the card again,
  // in every frame that has water in it.
  let own=null,mirrored=false;
  const swap={mesh,matrix:instanceMatrix,color:instanceColor};
  function reflect(camera,projection,terrain){
    const e=own??={ids:new Uint32Array(0),matrix:null,color:null,seen:new Matrix4(),shown:0,ready:null,terrain:null,revision:0};
    transform.multiplyMatrices(projection,camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    const ready=shrub?.ready??true;
    if(!e.seen.equals(transform)||e.ready!==ready||e.terrain!==terrain||e.revision!==terrain?.revision){
      e.seen.copy(transform);e.ready=ready;e.terrain=terrain;e.revision=terrain?.revision;
      viewPlanes(eyePlanes,transform.elements,camera.coordinateSystem,camera.reversedDepth);
      if(eye)eye.setFromMatrixPosition(camera.matrixWorld);
      const world=mesh.matrixWorld.elements,scale=Number.isFinite(maxDistance)?mesh.matrixWorld.getMaxScaleOnAxis():1;let flags=null,n=0,first=count,end=0;
      if(cells){
        limit.world=mesh.matrixWorld;limit.filter=terrain?.hidesWholes?terrain:undefined;limit.key=terrain?.revision;limit.reach=camera.userData.reach;
        if(limit.reach){limit.x=camera.matrixWorld.elements[12]-world[12];limit.z=camera.matrixWorld.elements[14]-world[14]}
        flags=gridFlags(transform,eyePlanes,null,sunPlanes,limit);
      }
      for(let i=0;i<count;i++){
        if(flags&&!flags[cells[i]]){i=runEnd[i];continue}
        if(tier&&ready){
          const x=matrices[i*16+12],y=matrices[i*16+13],z=matrices[i*16+14];
          const dx=world[0]*x+world[4]*y+world[8]*z+world[12]-eye.x,dz=world[2]*x+world[6]*y+world[10]*z+world[14]-eye.z;
          const dy=shrub?world[1]*x+world[5]*y+world[9]*z+world[13]-eye.y:0,d2=dx*dx+dz*dz+dy*dy;
          if((d2<switchAt[i])!==(tier==='near')||(endAt&&d2>=endAt[i]))continue;
        }
        if(Number.isFinite(maxDistance)&&centre.fromArray(balls,4*i).applyMatrix4(mesh.matrixWorld).distanceToSquared(eye)>(maxDistance+scale*balls[4*i+3])**2)continue;
        if(!inside(eyePlanes,i)||hidden(terrain,i,ball(i),mesh.matrixWorld))continue;
        if(n===e.ids.length)grow(e,n+1);
        if(e.ids[n]!==i+1){
          e.ids[n]=i+1;
          for(let k=0;k<16;k++)e.matrix.array[16*n+k]=matrices[16*i+k];
          if(colors)for(let k=0;k<3;k++)e.color.array[3*n+k]=colors[3*i+k];
          if(n<first)first=n;end=n+1;
        }
        n++;
      }
      e.shown=n;
      if(first<end){uploadSpan(e.matrix,first,end);if(colors)uploadSpan(e.color,first,end)}
    }
    if(!e.shown)return null;
    swap.count=mesh.count;mirrored=true;
    mesh.instanceMatrix=e.matrix;if(colors)mesh.instanceColor=e.color;mesh.count=e.shown;
    return swap;
  }
  // Few copies of a batch stand by a stream. The lists begin small and double.
  function grow(e,n){
    const size=Math.min(count,Math.max(32,2*n)),next=(old,width)=>{const a=new InstancedBufferAttribute(new Float32Array(size*width),width);if(old)a.array.set(old.array);a.setUsage(StreamDrawUsage);return a};
    const ids=new Uint32Array(size);ids.set(e.ids);e.ids=ids;
    e.matrix=next(e.matrix,16);if(colors)e.color=next(e.color,3);
  }
  swap.back=()=>{mesh.instanceMatrix=instanceMatrix;if(colors)mesh.instanceColor=instanceColor;mesh.count=swap.count;mirrored=false};
  /** `ease` keeps the copies that only the sun sees until the next change, and
      lets a reflection (`ease.mirror`) use lists of its own. */
  const select=(camera,shadow,projection=camera.projectionMatrix,terrain=null,ease=null)=>{
    if(ease?.mirror)return reflect(camera,projection,terrain);
    const cast=!!(mesh.castShadow&&shadow);
    // Chosen in an earlier frame, for a view that still holds (view-rounds.js).
    if(ease?.keep&&lastReady===(shrub?.ready??true))return eyeFirst?head:undefined;
    if(cast)sunMatrix.multiplyMatrices(shadow.projectionMatrix,shadow.matrixWorldInverse).multiply(mesh.matrixWorld);
    transform.multiplyMatrices(projection,camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    const ready=shrub?.ready??true;
    if(lastReady===ready&&lastSystem===camera.coordinateSystem&&lastDepth===camera.reversedDepth&&previous.equals(transform)
      &&lastTerrain===terrain&&lastRevision===terrain?.revision&&(hadShadow===cast||hadShadow&&!!ease)&&(!cast||previousSun.equals(sunMatrix)))return eyeFirst?head:undefined;
    lastTerrain=terrain;
    lastRevision=terrain?.revision;
    lastReady=ready;
    hadShadow=cast;
    if(cast){
      previousSun.copy(sunMatrix);
      if(plots)sunFrustum.setFromProjectionMatrix(sunMatrix,shadow.coordinateSystem,shadow.reversedDepth);
      viewPlanes(sunPlanes,sunMatrix.elements,shadow.coordinateSystem,shadow.reversedDepth);
    }
    previous.copy(transform);
    lastSystem=camera.coordinateSystem;
    lastDepth=camera.reversedDepth;
    if(plots)frustum.setFromProjectionMatrix(transform,camera.coordinateSystem,camera.reversedDepth);
    viewPlanes(eyePlanes,transform.elements,camera.coordinateSystem,camera.reversedDepth);
    // A citywide batch can have a kilometre-wide sphere. Cull individual
    // near details by their closest surface, in the same rebased frame as
    // the eye. Off-screen shadow casters still follow the light frustum.
    if(eye)eye.setFromMatrixPosition(camera.matrixWorld);
    const scale=Number.isFinite(maxDistance)?mesh.matrixWorld.getMaxScaleOnAxis():1;
    let visible=0, first=count, end=0, pending=0, seen=false;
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
    let turnover=switchAt,over=endAt;
    if(ease&&tier){
      wideSwitch??=overlap(switchAt,tier==='near'?SWAY:-SWAY);wideEnd??=overlap(endAt,SWAY);
      turnover=wideSwitch;over=wideEnd;
    }
    let start=0,stop=count;
    const world=mesh.matrixWorld.elements;
    if(ordered&&scale===1&&world[0]===1&&world[4]===0&&world[8]===0){
      const x=eye.x-world[12],reach=maxDistance+xPad+.001;
      start=lowerBound(x-reach);
      stop=lowerBound(x+reach);
    }
    let flags=null;
    if(cells){
      limit.world=mesh.matrixWorld;limit.filter=terrain?.hidesWholes?terrain:undefined;limit.key=terrain?.revision;
      limit.reach=camera.userData.reach;
      if(limit.reach){limit.x=camera.matrixWorld.elements[12]-world[12];limit.z=camera.matrixWorld.elements[14]-world[14]}
      flags=gridFlags(transform,eyePlanes,cast?sunMatrix:null,sunPlanes,limit);
    }
    for(let i=start;i<stop;i++){
      if(flags&&!flags[cells[i]]){i=runEnd[i];continue}
      // The shadow and colour passes share one upload. Apply the root
      // switch before accepting offscreen casters so a distant grove can
      // never also draw its high-detail twin. Include a tree's full
      // height above the eye in the short-range shadow allowance.
      let shadowCandidate=cast;
      if(tier&&ready){
        const x=matrices[i*16+12],y=matrices[i*16+13],z=matrices[i*16+14];
        const dx=world[0]*x+world[4]*y+world[8]*z+world[12]-eye.x,dz=world[2]*x+world[6]*y+world[10]*z+world[14]-eye.z;
        const height=world[1]*x+world[5]*y+world[9]*z+world[13]-eye.y,dy=shrub?height:0;
        const d2=dx*dx+dz*dz+dy*dy;
        if((d2<turnover[i])!==(tier==='near'))continue;
        if(over&&d2>=over[i])continue;
        if(nearCaster&&d2+height**2>casterReach2)shadowCandidate=false;
      }
      if(eyeFirst&&cast){
        if(inside(eyePlanes,i)&&!hidden(terrain,i,ball(i),mesh.matrixWorld))append(i);
        else if(inside(sunPlanes,i))deferred[pending++]=i;
        continue;
      }
      const plot=plots?.[i];
      if(!(shadowCandidate&&(plot?sunFrustum.intersectsBox(plot):inside(sunPlanes,i)))){
        if(Number.isFinite(maxDistance)&&centre.fromArray(balls,4*i).applyMatrix4(mesh.matrixWorld).distanceToSquared(eye)>
          (maxDistance+scale*balls[4*i+3])**2)continue;
        if(!(plot?frustum.intersectsBox(plot):inside(eyePlanes,i))||
          hidden(terrain,i,ball(i),mesh.matrixWorld)||
          (plot&&terrain?.occludedBox?.(plot,mesh.matrixWorld)))continue;
        seen=true;
        if(deferred&&cast){deferred[pending++]=i;continue}
      }else if(!seen&&(plot||inside(eyePlanes,i)))seen=true;
      append(i);
    }
    if(deferred){
      light=cast?shadow.owner??shadow:null;
      head=visible;
      for(let i=0;i<pending;i++)append(deferred[i]);
      total=visible;
    }
    // Only the sun meets it: nothing to draw for the eye (gl-batches.js).
    mesh._unseen=eyeFirst?!head:!seen;
    mesh.count=visible;
    if(first<end){
      uploadSpan(instanceMatrix,first,end);
      if(colors)uploadSpan(instanceColor,first,end);
    }
    if(eyeFirst)return head;
  };
  /** Another place for copy i. A matrix of noughts takes it out of the picture (jars/jars.js). */
  allPlacements.get(mesh).colors=colors;allPlacements.get(mesh).put=(i,m)=>{m.toArray(matrices,16*i);ids.fill(0xffffffff);previous.elements[0]=NaN;lastReady=undefined;if(own){own.ids.fill(0);own.seen.elements[0]=NaN}};
  registerGLSelection(mesh,select);mesh._stands=true;
  mesh.onBeforeRender=(renderer,_scene,camera)=>{
    // WebGL uploads matrices while projecting the scene, before the mesh
    // callback. Calling select here would change count a frame too early.
    if(!renderer?.isWebGLRenderer)select(camera,null);
    else if(eyeFirst&&!mirrored)mesh.count=head;
  };
  if(eyeFirst)mesh.onAfterRender=renderer=>{
    if(renderer?.isWebGLRenderer&&!mirrored)mesh.count=total;
  };
}

export function selectForGL(mesh,camera,shadow,projection,terrain,ease){
  return selections.get(mesh)?.(camera,shadow,projection,terrain,ease);
}
