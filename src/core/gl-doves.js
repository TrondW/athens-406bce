import {
  Box3,BufferGeometry,DynamicDrawUsage,Frustum,InstancedBufferAttribute,
  Matrix4,MeshDepthMaterial,Quaternion,Sphere,Vector3,
} from 'three';
import {doveAnimation} from '../living/flock.js';
import {registerGLSelection} from '../world/tree-batches.js';

// Three multiplies transformed by the instance matrix *after* begin_vertex.
// Work in the sculpt's axes and let that matrix supply the bird's yaw once.
const body=`
  attribute vec3 feed,flight,feedNormal,flightNormal;
`;
const feathers=`
  float doveAngle(float x){
    return .21+.96*sin(dovePose.y-.91*smoothstep(.08,.31,abs(x)));
  }
`;
const bodyPose='transformed+=feed*dovePose.x+flight*dovePose.y;';
const wingPose=`
  float angle=doveAngle(position.x);
  vec3 openWing=vec3(position.x*cos(angle),position.y+abs(position.x)*sin(angle),position.z);
  transformed=mix(vec3(0.,.108,0.),openWing,dovePose.x);
`;
const bodyLight=`
  objectNormal=mix(objectNormal,feedNormal,dovePose.x);
  objectNormal=mix(objectNormal,flightNormal,dovePose.y);
`;
const wingLight=`
  float tilt=sign(position.x)*doveAngle(position.x);
  objectNormal.xy=mat2(cos(tilt),sin(tilt),-sin(tilt),cos(tilt))*objectNormal.xy;
`;

function animate(material,wing){
  const compile=material.onBeforeCompile,key=material.customProgramCacheKey();
  material.customProgramCacheKey=()=>key+(wing?'/dove-wing':'/dove-body');
  material.onBeforeCompile=function(shader,renderer){
    compile.call(this,shader,renderer);
    shader.vertexShader=shader.vertexShader
      .replace('#include <common>','#include <common>\nattribute vec2 dovePose;\n'+(wing?feathers:body))
      .replace('#include <begin_vertex>','#include <begin_vertex>\n'+(wing?wingPose:bodyPose));
    if(!material.isMeshDepthMaterial)shader.vertexShader=shader.vertexShader
      .replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\n'+(wing?wingLight:bodyLight));
  };
}

// Rotate the authored feather normals by the change in surface orientation.
// Recomputing them outright would relight even stationary parts of the bird.
function poseNormals(g){
  const {position,normal}=g.attributes;
  const shape=new BufferGeometry().setIndex(g.index).setAttribute('position',position.clone());
  shape.computeVertexNormals();
  const rest=shape.attributes.normal.clone(),p=shape.attributes.position.array;
  const a=new Vector3(),b=new Vector3(),rotation=new Quaternion();
  for(const name of ['feed','flight']){
    const delta=g.attributes[name].array,rotated=normal.clone();
    for(let i=0;i<p.length;i++)p[i]=position.array[i]+delta[i];
    shape.computeVertexNormals();
    for(let i=0;i<normal.count;i++){
      a.fromBufferAttribute(rest,i);
      b.fromBufferAttribute(shape.attributes.normal,i);
      if(!a.lengthSq()||!b.lengthSq())continue;
      rotation.setFromUnitVectors(a,b);
      a.fromBufferAttribute(normal,i).applyQuaternion(rotation).toArray(rotated.array,i*3);
    }
    g.setAttribute(name+'Normal',rotated);
  }
}

export function prepareDoveBatch(mesh){
  const source=doveAnimation.get(mesh);
  if(!source)return;
  const {pose,transforms,beat}=source,colors=mesh.instanceColor;
  const dynamic=n=>new InstancedBufferAttribute(new Float32Array(mesh.count*n),n).setUsage(DynamicDrawUsage);
  const state=dynamic(2),g=mesh.geometry;
  mesh.instanceMatrix=dynamic(16);
  mesh.instanceColor=dynamic(3);
  g.setAttribute('dovePose',state);
  if(!beat)poseNormals(g);
  const depth=new MeshDepthMaterial();
  mesh.customDepthMaterial=depth;
  mesh.addEventListener('dispose',()=>depth.dispose());
  animate(mesh.material,!!beat);
  animate(depth,!!beat);

  // Conservative flock envelope computed once from home poses plus max
  // startle flight radius (15 m), peak arc/terrain slope (+20 m) and wingspan.
  const box=new Box3(),center=new Vector3(),pos=new Vector3(),margin=22;
  for(let i=0;i<transforms.count;i++){
    pos.fromArray(transforms.array,i*16+12);
    box.expandByPoint(pos);
  }
  if(!box.isEmpty()){
    box.expandByScalar(margin);
    mesh.boundingBox=box;
    box.getCenter(center);
    let radius=0;
    for(let i=0;i<transforms.count;i++){
      const d=pos.fromArray(transforms.array,i*16+12).distanceTo(center);
      if(d>radius)radius=d;
    }
    mesh.boundingSphere=new Sphere(center,radius+margin);
  }

  const view=new Frustum(),light=new Frustum(),matrix=new Matrix4();
  // Local to the entire flock. Encloses every pose including the primaries
  // at the ends of the beat. The matrices contain translation and yaw only.
  const bound=new Sphere(undefined,.46),worldBound=new Sphere(undefined,.46);
  mesh.userData.hasShadowCaster=frustum=>{
    const scale=mesh.matrixWorld.getMaxScaleOnAxis();
    for(let i=0;i<transforms.count;i++){
      if(beat&&!pose.getY(i))continue;
      worldBound.center.fromArray(transforms.array,i*16+12);
      worldBound.center.y+=.12;
      worldBound.center.applyMatrix4(mesh.matrixWorld);
      worldBound.radius=.46*scale;
      if(frustum.intersectsSphere(worldBound))return true;
    }
    return false;
  };
  const slots=new Int32Array(transforms.count).fill(-1);
  let lastCount=0,lastTransform=-1,lastColor=-1,lastPose=-1,lastBeat=-1;
  registerGLSelection(mesh,(camera,shadow,projection,terrain)=>{
    const cast=mesh.castShadow&&shadow;
    matrix.multiplyMatrices(projection,camera.matrixWorldInverse).multiply(mesh.matrixWorld);
    view.setFromProjectionMatrix(matrix,camera.coordinateSystem,camera.reversedDepth);
    if(cast){
      matrix.multiplyMatrices(shadow.projectionMatrix,shadow.matrixWorldInverse).multiply(mesh.matrixWorld);
      light.setFromProjectionMatrix(matrix,shadow.coordinateSystem,shadow.reversedDepth);
    }
    let n=0,slotsChanged=false;
    for(let i=0;i<transforms.count;i++){
      const spread=pose.getY(i);
      if(beat&&!spread)continue; // The folded feathers are part of the body.
      bound.center.fromArray(transforms.array,i*16+12);
      bound.center.y+=.12;
      if(!(cast&&light.intersectsSphere(bound))&&
        (!view.intersectsSphere(bound)||terrain?.occluded(bound,mesh.matrixWorld)))continue;
      if(slots[n]!==i){slots[n]=i;slotsChanged=true}
      n++;
    }
    if(n!==lastCount)slotsChanged=true;
    mesh.count=n;
    lastCount=n;
    if(!n)return;
    if(slotsChanged||transforms.version!==lastTransform){
      for(let j=0;j<n;j++)mesh.instanceMatrix.copyAt(j,transforms,slots[j]);
      mesh.instanceMatrix.needsUpdate=true;
      lastTransform=transforms.version;
    }
    if(slotsChanged||colors.version!==lastColor){
      for(let j=0;j<n;j++)mesh.instanceColor.copyAt(j,colors,slots[j]);
      mesh.instanceColor.needsUpdate=true;
      lastColor=colors.version;
    }
    if(slotsChanged||pose.version!==lastPose||(beat&&beat.version!==lastBeat)){
      for(let j=0;j<n;j++){
        const i=slots[j];
        if(beat)state.setXY(j,pose.getY(i),beat.getX(i));
        else state.setXY(j,pose.getX(i),pose.getY(i));
      }
      state.needsUpdate=true;
      lastPose=pose.version;
      if(beat)lastBeat=beat.version;
    }
  });
}
