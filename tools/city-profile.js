// Conservative workload estimate after the timed section. Filtered instance
// arrays still contain the last eye pass. Match the jittered frustum and
// remove the same solids before ranking, even after visibility is restored.
// Excludes shadow passes, skinning cost and fragment overdraw.
import {Frustum,Matrix4,Sphere} from '../node_modules/three/build/three.core.js';

// Each series measures CPU submission time in ms across the whole timed
// view, including ordinary frames. draw contains city and post. post spans
// atmosphere, temporal resolve, the glow pyramid, eye adaptation and output.
export function stageTimes(){
  const names=['update','prepare','water','draw','city','post','atmosphere','resolve','pyramid','adapt','present',
    'actorTrianglesSkipped','cityTriangles','cityCalls'];
  const samples=Object.fromEntries(names.map(name=>[name,[]]));
  return {
    sample(stages){
      for(const key of names)if(Number.isFinite(stages[key]))samples[key].push(stages[key]);
    },
    summary(){
      const result={};
      for(const key of names){
        const a=samples[key];
        if(!a.length)continue;
        a.sort((x,y)=>x-y);
        result[key]={median:a[Math.floor(a.length/2)],p95:a[Math.ceil(a.length*.95)-1],worst:a.at(-1)};
      }
      return result;
    },
  };
}

// A moving view can cost more than a still with the same camera. Keep
// separate distributions for the animation ticks with fresh and reused
// sun maps. These are CPU submission timings, not GPU time queries.
export function walkStages(){
  const fresh=stageTimes(),cached=stageTimes();
  let updates=0,reuses=0;
  return {
    sample(stages){
      if(stages.shadow){updates++;fresh.sample(stages)}
      else {reuses++;cached.sample(stages)}
    },
    summary(){
      return {updates,reuses,fresh:fresh.summary(),cached:cached.summary()};
    },
  };
}

function trianglesFor(o,g=o.geometry){
  const total=g.index?.count??g.attributes.position?.count??0;
  const start=Math.max(0,g.drawRange.start),end=Math.min(total,g.drawRange.start+g.drawRange.count);
  let count=0;
  if(Array.isArray(o.material)){
    for(const group of g.groups){
      if(!o.material[group.materialIndex]?.visible)continue;
      const span=Math.min(end,group.start+group.count)-Math.max(start,group.start);
      if(span>0)count+=Math.floor(span/3);
    }
  }else if(o.material?.visible&&end>start)count=Math.floor((end-start)/3);
  return count*(o.isInstancedMesh?o.count:1);
}

export function profileFrame(engine){
  const camera=engine.camera;
  const eye=engine.batchPass?.profileEye?.(camera);
  const frustum=eye?.frustum??new Frustum().setFromProjectionMatrix(
    new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse),
    camera.coordinateSystem,camera.reversedDepth);
  const loads=new Map(), categories={};
  const instance=new Matrix4(), bound=new Sphere();
  let offCamera=0, farBark=0;
  let triangles=0,meshes=0,frustumTriangles=0,frustumMeshes=0;
  engine.worldRoot.traverseVisible(o=>{
    if(!o.isMesh||!camera.layers.test(o.layers)||
      (o.frustumCulled&&!frustum.intersectsObject(o)))return;
    let count=trianglesFor(o,eye?.geometry?.get(o));
    if(!count)return;
    frustumTriangles+=count;
    frustumMeshes++;
    if(eye?.hidden.has(o))return;
    if(eye?.counts?.has(o))count=count/o.count*eye.counts.get(o);
    triangles+=count;
    meshes++;
    const g=o.geometry;
    const name=o.name||o.parent?.name||o.material.name||'unnamed';
    const grove=/^attica-.*-(?:bark|foliage)-/.test(name);
    const category=grove?(name.includes('-bark-')?'bark':'canopy'):
      /citizen|crowd|hero_|resident|^interior-artisan:/.test(name)?'people':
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
  return {triangles,meshes,categories,offCamera,farBark,frustumTriangles,frustumMeshes,
    eyeTriangles:triangles,eyeMeshes:meshes,
    largest:[...loads].sort((a,b)=>b[1]-a[1]).slice(0,18)};
}
