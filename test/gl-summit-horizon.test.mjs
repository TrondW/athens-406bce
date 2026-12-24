import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {
  DirectionalLight,Float32BufferAttribute,Frustum,Group,InstancedMesh,
  Matrix4,MeshBasicMaterial,PerspectiveCamera,Vector3,
} from 'three';
import {buildParthenon,parthenon} from '../src/arch/parthenon.js';
import {prostyleTemple} from '../src/arch/temple.js';
import {nikePlan} from '../src/arch/nike-plan.js';
import {slopeSurface} from '../src/city/peripatos-stone.js';
import {terrainHorizon} from '../src/core/gl-horizon.js';
import {createBatchPass,prepareGLBatch} from '../src/core/gl-batches.js';
import {declareRole} from '../src/core/roles.js';
import {mirrorWaterCamera} from '../src/core/gl-water.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {writeCorePoint,corePitch} from '../src/world/athens_terrain_mesh.js';
import {summitPoint} from '../src/world/parthenon-axis.js';
import {SHOTS} from '../tools/city-views.mjs';

const material=new MeshBasicMaterial();
let points,temple,nike,base;
before(async()=>{
  const original=globalThis.fetch;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=original}
  // Include both the eastern valley and the displaced summit ridge.
  const data=new Float32Array(3*513*513);
  for(let j=0;j<=512;j++)for(let i=0;i<=512;i++)
    writeCorePoint(data,i+513*j,corePitch*(i-256),corePitch*(j-256));
  points=new Float32BufferAttribute(data,3);
  const {W,L}=parthenon,grid=[-.5,0,.5];
  base=Math.max(heightAt(...summitPoint(0,0))+1.55,...grid.flatMap(i=>grid.map(j=>
    heightAt(...summitPoint(i*(W+4),j*(L+4)))+.45)));
  temple=buildParthenon({flights:[]});
  const s=MONUMENTS_406BCE.athena_nike;
  nike=prostyleTemple({...s,amphi:true,detail:.8,tread:.36,stepH:.28,walkableFloor:true,plan:nikePlan(s)});
});

function fixture(){
  const world=new Group(),eye=new PerspectiveCamera(49,16/9,.45,2000);
  const sun=new DirectionalLight(),pass=createBatchPass(sun,eye);
  // Exact counts: without the margin for small movements (see steady-view.test.mjs).
  pass.steady=false;
  pass.terrain=terrainHorizon(points,world);
  const rows=[];
  function add(building,spec,y,label,key){
    const {geometry,matrices}=building.inst.get(key);
    const row=new InstancedMesh(geometry,material,matrices.length);
    matrices.forEach((m,i)=>row.setMatrixAt(i,m));
    row.name=label+':'+key;
    declareRole(row,building.roles[key]??{});
    row.position.set(spec.enu[0],y,spec.enu[1]);
    row.rotation.y=bearingToRotY(spec.bearingDeg);
    prepareGLBatch(row);
    assert.ok(row.userData.filteredTrees);
    world.add(row);
    pass.batches.push(row);
    const bounds=matrices.map(m=>{
      const b=geometry.boundingSphere.clone().applyMatrix4(m);
      b.radius+=2;
      return b;
    });
    rows.push({row,bounds});
  }
  for(const key of ['columns','porchColumns'])add(temple,MONUMENTS_406BCE.parthenon,base,'Parthenon',key);
  const s=MONUMENTS_406BCE.athena_nike;
  for(const key of ['columns','cornerColumns'])add(nike,s,heightAt(...s.enu)+4.2,'TempleOfAthenaNike',key);
  function view(id,offset=0){
    world.position.set(offset,-offset/4,-offset);
    world.updateMatrixWorld(true);
    const {posXZ:[x,z],targetXZ:[u,v],fov,dy,tdy}=SHOTS.find(f=>f.id===id);
    eye.fov=fov;
    eye.updateProjectionMatrix();
    eye.position.set(x,heightAt(x,z)+dy,z).add(world.position);
    eye.lookAt(new Vector3(u,heightAt(u,v)+tdy,v).add(world.position));
    eye.updateMatrixWorld();
    pass.projection.copy(eye.projectionMatrix);
  }
  function submit(camera=eye){
    pass.beforeRender({shadowMap:{enabled:false}},null,camera);
    const counts=rows.map(({row})=>row.count);
    pass.restore();
    return counts;
  }
  function visible(camera){
    const frustum=new Frustum().setFromProjectionMatrix(
      new Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    return rows.map(({row,bounds})=>bounds.filter(b=>frustum.intersectsSphere(b.clone().applyMatrix4(row.matrixWorld))).length);
  }
  return {eye,pass,rows,view,submit,visible};
}

test('the summit behind the south cliff disappears only in the eye draw',()=>{
  const {eye,view,submit,visible}=fixture();
  const mirror=new PerspectiveCamera();
  for(const shift of [0,512]){
    view(5,shift);
    assert.deepEqual(visible(eye),[46,12,4,4]);
    const result=submit();
    // The surveyed rim lets the upper columns show above the cliff from here.
    // Those standing wholly behind it are still left out.
    assert.ok(result[0]<46&&result[1]<12,'drawn '+result);
    assert.ok(mirrorWaterCamera(eye,mirror,eye.position.y-1.5));
    assert.deepEqual(visible(mirror),[46,12,4,4]);
    assert.deepEqual(submit(mirror),visible(mirror));
    assert.deepEqual(submit(),result);
    // From beside each temple the real silhouette must remain intact.
    for(const id of [10,11,12,13,14,18]){
      view(id,shift);
      const want=visible(eye),drawn=submit(),rows=id===18?[2,3]:[0];
      assert.ok(rows.some(i=>want[i]>0));
      for(const i of rows)assert.equal(drawn[i],want[i],'view '+id);
    }
  }
});

test('rejected summit columns are behind real displaced terrain on every sampled ray',()=>{
  const {eye,pass,rows,view}=fixture(),floor=slopeSurface();
  const offsets=[new Vector3()];
  for(let axis=0;axis<3;axis++)for(const sign of [-1,1])offsets.push(new Vector3().setComponent(axis,sign));
  const p=new Vector3(),end=new Vector3();
  let samples=0;
  for(const id of [4,5,16,17,20,73,77,82]){
    view(id);
    const active=pass.terrain.begin(eye);
    if(id===82){
      assert.ok(active);
      const {row,bounds}=rows[0];
      const hidden=bounds.filter(b=>pass.terrain.occluded(b,row.matrixWorld));
      assert.ok(hidden.length<bounds.length);
    }
    if(!active)continue;
    for(const {row,bounds} of rows)for(const b of bounds){
      if(!pass.terrain.occluded(b,row.matrixWorld))continue;
      const target=b.clone().applyMatrix4(row.matrixWorld);
      for(const offset of offsets){
        end.copy(target.center).addScaledVector(offset,target.radius);
        let hit=false;
        const steps=Math.ceil(eye.position.distanceTo(end));
        for(let k=1;k<steps&&!hit;k++){
          p.lerpVectors(eye.position,end,k/steps);
          hit=floor(p.x,p.z)>p.y+.04;
        }
        assert.ok(hit,'no terrain interception at '+id+' towards '+end.toArray());
        samples++;
      }
    }
  }
  assert.ok(samples>=20*7,'only '+samples+' rays');
});
