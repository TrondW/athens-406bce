import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BoxGeometry,DirectionalLight,InstancedMesh,Matrix4,Mesh,MeshBasicMaterial,PerspectiveCamera,Scene,
} from 'three';
import {createBatchPass,prepareGLBatch} from '../src/core/gl-batches.js';
import {profileFrame,stageTimes,walkStages} from '../tools/city-profile.js';

test('CPU submission summaries retain ordinary frames and distinguish the tail from the slowest draw',()=>{
  const profile=stageTimes();
  const stages={city:0,post:0,shadow:false};
  assert.deepEqual(profile.summary(),{});
  for(let i=20;i>=1;i--){
    stages.city=i===20?84:i;
    stages.post=i*.25;
    profile.sample(stages);
  }
  assert.deepEqual(profile.summary(),{
    city:{median:11,p95:19,worst:84},post:{median:2.75,p95:4.75,worst:5},
  });
});

function fixture(){
  const worldRoot=new Scene(),camera=new PerspectiveCamera(60,1,.12,2000);
  const sun=new DirectionalLight(),batchPass=createBatchPass(sun,camera);
  const engine={camera,worldRoot,batchPass,stats:{visibility:batchPass.stats}};
  worldRoot.add(camera,sun,sun.target);
  function solid(name,x,z,g=new BoxGeometry()){
    const m=new Mesh(g,new MeshBasicMaterial());
    m.name=name;
    m.position.set(x,0,z);
    g.computeBoundingSphere();
    worldRoot.add(m);
    batchPass.solids.push(m);
    return m;
  }
  function draw(eye=camera){
    worldRoot.updateMatrixWorld(true);
    eye.updateMatrixWorld();
    batchPass.beforeRender({shadowMap:{enabled:false}},worldRoot,eye);
    batchPass.restore();
  }
  return {worldRoot,batchPass,camera,engine,solid,draw};
}

test('restored solids stay out of the measured totals, categories and largest names for one eye pass',()=>{
  const {batchPass,camera,engine,solid,draw}=fixture();
  const cliff=solid('terrain-rock',0,-40,new BoxGeometry(4,4,4,12,12,12));
  const wall=solid('ashlar',0,-30);
  solid('ashlar',0,-12);
  solid('behind-eye',0,20);
  batchPass.terrain={begin:()=>true,occluded:(_,world)=>world.elements[14]<-20};
  draw();
  assert.ok(cliff.visible&&wall.visible);
  wall.visible=false;
  batchPass.restore(); // the engine's finally block runs after the scene hook
  assert.equal(wall.visible,false);
  wall.visible=true;
  const reflection=camera.clone();
  reflection.rotateY(Math.PI);
  draw(reflection);
  const result=profileFrame(engine);
  assert.equal(result.frustumMeshes,3);
  assert.equal(result.frustumTriangles,12*12*12+24);
  assert.equal(result.eyeMeshes,result.meshes);
  assert.equal(result.meshes,1);
  assert.equal(result.eyeTriangles,result.triangles);
  assert.equal(result.triangles,12);
  assert.deepEqual(result.categories,{other:12});
  assert.deepEqual(result.largest,[['ashlar',12]]);
  batchPass.terrain=null;
  draw();
  const open=profileFrame(engine);
  assert.equal(open.triangles,result.frustumTriangles);
  assert.deepEqual(open.largest,[['terrain-rock',12*12*12],['ashlar',24]]);
});

test('temporal jitter uses the sampled frustum even after the projection is restored',()=>{
  const {camera,engine,solid,draw}=fixture();
  solid('edge',1000/camera.projectionMatrix.elements[0]+.25,-1000,new BoxGeometry(.01,.01,.01));
  assert.equal(profileFrame(engine).meshes,0);
  camera.projectionMatrix.elements[8]=.001;
  draw();
  camera.updateProjectionMatrix();
  assert.equal(profileFrame(engine).meshes,1);
  draw();
  assert.equal(profileFrame(engine).meshes,0);
});

test('profiles use active instance counts and visible groups clipped to the indexed draw range',()=>{
  const {engine,worldRoot,batchPass,solid,draw}=fixture();
  const multi=solid('multicolour',0,-8);
  multi.material=Array.from({length:6},()=>new MeshBasicMaterial());
  multi.material[4].visible=false;
  multi.geometry.setDrawRange(21,30);
  const m=new InstancedMesh(new BoxGeometry(1,1,1,14,14,14),new MeshBasicMaterial(),8);
  m.name='stools';
  m.userData.staticPlacements=true;
  for(let i=0;i<8;i++)m.setMatrixAt(i,new Matrix4().makeTranslation(12*i,0,-8));
  worldRoot.add(m);
  prepareGLBatch(m);
  batchPass.batches.push(m);
  draw();
  assert.equal(m.count,1);
  const profile=profileFrame(engine);
  assert.deepEqual(profile.largest,[['stools',12*14*14],['multicolour',3]]);
  assert.deepEqual(profile.categories,{other:12*14*14+3});
  assert.equal(profile.triangles,profile.categories.other);
});

test('artisans contribute to the same visible people total as the street cast',()=>{
  const {engine,solid,draw}=fixture();
  solid('interior-artisan:tavern-keeper:mat_skin',0,-6);
  solid('interior-artisan:tavern-keeper:mat_chiton',0,-6);
  solid('interior-artisan:tavern-patron:mat_skin',0,6);
  solid('citizens:agora-walkers',1,-7);
  solid('workshop-counter',0,-5);
  draw();
  const profile=profileFrame(engine);
  assert.equal(profile.categories.people,36);
  assert.equal(profile.categories.other,12);
  assert.equal(profile.triangles,48);
});

test('walk timing separates updated sun maps and cached ticks without changing the frame measurements',()=>{
  const passes=walkStages(),t={shadow:true,city:49,prepare:2};
  passes.sample(t);
  t.shadow=false;t.city=20;passes.sample(t);
  t.city=18;passes.sample(t);
  const {updates,reuses,fresh,cached}=passes.summary();
  assert.equal(updates,1);
  assert.equal(reuses,2);
  assert.equal(fresh.city.median,49);
  assert.equal(cached.city.worst,20);
  assert.equal(fresh.prepare.median,2);
  assert.deepEqual(t,{shadow:false,city:18,prepare:2});
});
