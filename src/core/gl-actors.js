import {BufferGeometry,DynamicDrawUsage,Matrix4,Sphere} from 'three';

// Indices into the simulation's pose array. Siblings (skin, drape, eyes,
// etc.) can reuse both the result and its GPU buffers, but casters need a
// separate list on frames that also rebuild the sun map.
function selection(capacity){
  return {world:new Matrix4(),slots:new Uint32Array(capacity),revision:0,
    streams:new WeakMap(),parts:new WeakMap()};
}

function stream(row,source){
  let item=row.streams.get(source);
  if(!item){
    item={attribute:source.clone().setUsage(DynamicDrawUsage)};
    row.streams.set(source,item);
  }
  // Seated spectators can stay in the same seats for many frames. A
  // walker can change pose while retaining their dye and their index.
  if(item.revision!==row.revision||item.version!==source.version){
    for(let i=0;i<row.count;i++)item.attribute.copyAt(i,source,row.slots[i]);
    item.attribute.needsUpdate=true;
    item.version=source.version;
    item.revision=row.revision;
  }
  return item.attribute;
}

// Bind only for the eye draw. Preserve the actual mesh arrays for the
// reflection, contact queries, level changes and the next dialogue tick.
function compact(row,mesh,switched){
  const source=mesh.geometry,matrix=mesh.instanceMatrix;
  let variants=row.parts.get(mesh);
  if(!variants){
    variants=new WeakMap();
    row.parts.set(mesh,variants);
  }
  let draw=variants.get(source);
  // A loader can rebind an attribute without replacing the geometry or
  // incrementing the old buffer's version. Never draw the previous actor.
  if(draw){
    let n=0;
    for(const name in source.attributes){
      if(draw.bindings[name]!==source.attributes[name])return row.end;
      n++;
    }
    if(draw.size!==n||draw.geometry.index!==source.index)return row.end;
  }
  if(!draw){
    for(const [name,a] of Object.entries(source.attributes)){
      if(a.data?.isInstancedInterleavedBuffer||(name.startsWith('aCit')&&!a.isInstancedBufferAttribute)||
        (a.isInstancedBufferAttribute&&(a.meshPerAttribute!==1||a.count<matrix.count)))return row.end;
    }
    const geometry=new BufferGeometry().setIndex(source.index),attributes=[];
    geometry.boundingSphere=source.boundingSphere;
    geometry.boundingBox=source.boundingBox;
    for(const [name,a] of Object.entries(source.attributes)){
      if(a.isInstancedBufferAttribute){
        attributes.push(a);
        geometry.setAttribute(name,stream(row,a));
      }else geometry.setAttribute(name,a);
    }
    source.addEventListener('dispose',()=>{variants.delete(source);geometry.dispose()});
    draw={mesh,source,geometry,attributes,previousMatrix:matrix,
      bindings:{...source.attributes},size:Object.keys(source.attributes).length};
    variants.set(source,draw);
  }else for(const a of draw.attributes)stream(row,a);
  switched.push(draw);
  mesh.instanceMatrix=stream(row,matrix);
  mesh.geometry=draw.geometry;
  return row.count;
}

// An upright, resting figure is narrower than the sphere around their
// entire body. Retain its full vertical span and every sun caster. A step,
// speech, an active gaze, a staff or a tilted parent uses the larger bound.
function outsideStanding(planes,world,pose,scale,motion,gaze,i){
  if(!motion.isInstancedBufferAttribute||motion.itemSize!==4||motion.meshPerAttribute!==1||motion.getX(i)!==0)return false;
  if(gaze&&(!gaze.isInstancedBufferAttribute||gaze.itemSize!==3||gaze.meshPerAttribute!==1||
    gaze.getX(i)!==0||gaze.getY(i)!==0||gaze.getZ(i)!==0))return false;
  const m=pose.elements;
  if(scale<.88||scale>1.16||Math.abs(m[4])+Math.abs(m[6])>.035)return false;
  // The outermost resting hand, scroll or jug starts within 51 cm of the
  // axis. Leave 33 cm for elbow turns, leaning, fabric and posture. Pose
  // displacements in gl-citizen-motion are measured in unscaled metres.
  const halfWidth=.51*scale+.33;
  for(const plane of planes){
    if(plane.distanceToPoint(world.center)<-halfWidth-Math.abs(plane.normal.y)*world.radius)return true;
  }
  return false;
}

export function actorSelector(){
  const visible=new WeakMap(),casting=new WeakMap();
  const pose=new Matrix4(),local=new Sphere(),world=new Sphere();
  return (mesh,view,filter,shadowView,passId,switched)=>{
    const cache=shadowView?casting:visible;
    const {instanceMatrix:matrix,count,geometry:g}=mesh;
    const {actorCentre,actorRadius}=mesh.userData;
    const w=mesh.matrixWorld.elements;
    const standing=mesh.userData.actorStanding&&w[0]===1&&w[5]===1&&w[10]===1&&
      !w[1]&&!w[2]&&!w[4]&&!w[6]&&!w[8]&&!w[9];
    const motion=standing&&g.attributes.aCitMotion,gaze=standing&&g.attributes.aCitGaze;
    let row=cache.get(matrix);
    if(!row){
      row=selection(matrix.count);
      cache.set(matrix,row);
    }
    // Two meshes can share a pose array but have different parents.
    while(row.id===passId&&(row.total!==count||row.centre!==actorCentre||row.motion!==motion||row.gaze!==gaze||
      row.radius!==actorRadius||!row.world.equals(mesh.matrixWorld)))
      row=row.next??=selection(matrix.count);
    if(row.id!==passId){
      row.world.copy(mesh.matrixWorld);
      row.motion=motion;row.gaze=gaze;
      row.id=passId;row.total=count;row.centre=actorCentre;row.radius=actorRadius;
      let n=0;
      for(let i=0;i<count;i++){
        mesh.getMatrixAt(i,pose);
        local.center.set(0,actorCentre,0);
        local.radius=actorRadius;
        local.applyMatrix4(pose);
        world.copy(local).applyMatrix4(mesh.matrixWorld);
        if(!shadowView?.intersectsSphere(world)&&
          (!view.intersectsSphere(world)||
            (motion&&outsideStanding(view.planes,world,pose,world.radius/actorRadius,motion,gaze,i))||
            filter?.occluded(local,mesh.matrixWorld)))continue;
        if(row.slots[n]!==i){row.slots[n]=i;row.revision++}
        n++;
      }
      if(row.count!==n)row.revision++;
      row.count=n;
      row.end=n?row.slots[n-1]+1:0;
    }
    // No copies for whole pools or a contiguous prefix. Unrecognised
    // layouts, including partially loaded citizens, retain their slots.
    if(row.count===row.end||!g.attributes.aCitChiton||mesh.instanceColor||matrix.meshPerAttribute!==1||
      g.groups.length||g.drawRange.start||g.drawRange.count!==Infinity)return row.end;
    return compact(row,mesh,switched);
  };
}
