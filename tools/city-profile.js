// Conservative workload estimate after the timed section. Filtered instance
// arrays still contain the last eye pass, but occluded solids were restored.
// Excludes shadow passes, skinning cost and fragment overdraw.
import {Frustum,Matrix4,Sphere} from '../node_modules/three/build/three.core.js';
export function profileFrame(engine){
  const camera=engine.camera;
  const vp=new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse);
  const frustum=new Frustum().setFromProjectionMatrix(vp,camera.coordinateSystem,camera.reversedDepth);
  const loads=new Map(), categories={};
  const instance=new Matrix4(), bound=new Sphere();
  let offCamera=0, farBark=0;
  let triangles=0, meshes=0;
  engine.worldRoot.traverseVisible(o=>{
    if(!o.isMesh||!camera.layers.test(o.layers)||!o.material?.visible||
      (o.frustumCulled&&!frustum.intersectsObject(o)))return;
    const g=o.geometry;
    const total=g.index?.count??g.attributes.position?.count??0;
    const count=Math.floor(Math.min(total,g.drawRange.count)/3)*(o.isInstancedMesh?o.count:1);
    if(!count)return;
    triangles+=count;
    meshes++;
    const name=o.name||o.parent?.name||o.material.name||'unnamed';
    const grove=/^attica-.*-(?:bark|foliage)-/.test(name);
    const category=grove?(name.includes('-bark-')?'bark':'canopy'):
      /citizen|crowd|hero_|resident/.test(name)?'people':
      /terrain|embankment|rock/.test(name)?'ground':'other';
    categories[category]=(categories[category]||0)+count;
    if(grove&&o.isInstancedMesh&&!o.castShadow&&g.boundingSphere){
      for(let i=0;i<o.count;i++){
        o.getMatrixAt(i,instance);
        bound.copy(g.boundingSphere).applyMatrix4(instance).applyMatrix4(o.matrixWorld);
        bound.radius+=2;
        if(!frustum.intersectsSphere(bound))offCamera+=count/o.count;
        else if(category==='bark'&&bound.distanceToPoint(camera.position)>100)farBark+=count/o.count;
      }
    }
    loads.set(name,(loads.get(name)||0)+count);
  });
  const visibility=engine.stats?.visibility;
  return {triangles,meshes,categories,offCamera,farBark,
    eyeTriangles:Math.max(0,triangles-(visibility?.triangles||0)),
    eyeMeshes:Math.max(0,meshes-(visibility?.hidden||0)),
    largest:[...loads].sort((a,b)=>b[1]-a[1]).slice(0,18)};
}
