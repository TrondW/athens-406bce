import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Color,DirectionalLight,InstancedMesh,Matrix4,MeshStandardMaterial,PerspectiveCamera,Scene} from 'three';
import {createBatchPass,prepareGLBatch} from '../src/core/gl-batches.js';
import {roleOf} from '../src/core/roles.js';

const castsStreetShadow=name=>roleOf({name}).shadow==='street';
import {profileFrame} from '../tools/city-profile.js';

function street(name='neighborhoods:arch3-wall:m2_1'){
  const mesh=new InstancedMesh(new BoxGeometry(2,2,2,10,10,10),new MeshStandardMaterial(),9);
  mesh.name=name;
  const m=new Matrix4();
  for(let i=0;i<9;i++){
    mesh.setMatrixAt(i,m.makeTranslation((i-4)*12,0,-24));
    mesh.setColorAt(i,new Color(i/16,.4,.3));
  }
  mesh.castShadow=true;
  prepareGLBatch(mesh);
  const eye=new PerspectiveCamera(25,1,.1,80),light=new DirectionalLight(),scene=new Scene();
  light.castShadow=true;
  light.position.set(24,0,100);light.target.position.set(24,0,-24);
  scene.add(light,light.target,mesh,eye);
  const hook=createBatchPass(light,eye);
  hook.batches.push(mesh);
  const renderer={isWebGLRenderer:true,shadowMap:{enabled:true,autoUpdate:false,needsUpdate:false}};
  function submit(camera=eye,shadow=false){
    scene.updateMatrixWorld();camera.updateMatrixWorld();
    renderer.shadowMap.needsUpdate=shadow;
    hook.beforeRender(renderer,scene,camera);
    const ids=[];
    for(let j=0;j<mesh.count;j++){
      const id=mesh.instanceColor.getX(j)*16;
      mesh.getMatrixAt(j,m);
      assert.equal(m.elements[12],(id-4)*12);
      ids.push(id);
    }
    const version=mesh.instanceMatrix.version;
    mesh.onBeforeRender(renderer,scene,camera);
    assert.equal(mesh.instanceMatrix.version,version);
    assert.equal(mesh.count,ids.length);
    return ids;
  }
  return {mesh,submit,eye,sun:light};
}

test('fixed columns, bronze tripods and carved basins keep offscreen shadow casters between eye passes',()=>{
  for(const name of ['propylaea:outer-order','erechtheion:west-ionic-columns',
    'acropolis:honorific-ionic-cols','acropolis-ded:bronze-delphic-tripods',
    'ApolloDelphinios:columns','ApolloDelphinios:porchColumns',
    'civic:washing-basins','civic:washing-basins:c2_2']){
    const {mesh,submit,eye}=street(name);
    assert.ok(mesh.userData.filteredTrees,name);
    assert.deepEqual(submit(),[4]);
    assert.deepEqual(submit(eye,true),[6,4]);
    // A frame without a new sun map keeps the list and sends nothing.
    assert.deepEqual(submit(),[6,4]);
    assert.ok(!street(name+'-moving').mesh.userData.filteredTrees);
  }
  assert.ok(!street('civic:washing-water:c2_2').mesh.userData.filteredTrees);
});

test('market cells cast offscreen shadows without drawing the whole district',()=>{
  for(const name of ['athens-wicker-baskets-wide','polyhaven-wooden-tables-02:c1_0',
    'agora:storage-pithoi-sealed:c2_2','r46:district-stall-frames',
    'athens-streetfront-awning-frames:c1_1','athens-streetfront-awnings',
    'athens-supply-cart-timber','athens-supply-cart-sacks:c0_1']){
    assert.ok(castsStreetShadow(name));
    const {submit,eye}=street(name);
    assert.deepEqual(submit(),[4]);
    assert.deepEqual(submit(eye,true),[6,4]);
    // A frame without a new sun map keeps the list and sends nothing.
    assert.deepEqual(submit(),[6,4]);
  }
  for(const name of ['r46:district-trough-water','athens-living:golden-sunlit-dust-motes',
    'polyhaven-grass','animals:donkey','r46:district-herm-wreaths'])
    assert.equal(castsStreetShadow(name),false);
});

test('WebGL submits the eye plus offscreen sun casters before uploading arrays',()=>{
  const {mesh,submit,eye,sun}=street();
  assert.deepEqual(submit(),[4]);
  assert.deepEqual(submit(eye,true),[6,4]);
  // The casters come first, and the sun's map draws no others.
  const renderer={isWebGLRenderer:true};
  mesh.onBeforeShadow(renderer,mesh,eye,sun.shadow.camera);assert.equal(mesh.count,1);
  mesh.onAfterShadow(renderer,mesh,eye,sun.shadow.camera);assert.equal(mesh.count,2);
  assert.deepEqual(submit(eye),[6,4]);
  // The casters stay in the list, ready for the next map.
  eye.position.x=-12;
  assert.deepEqual(submit(eye),[6,3]);
  assert.deepEqual(submit(eye,true),[6,3]);
});

test('a reflection and a rebase leave the main pass independent and keep dyes aligned',()=>{
  const {mesh,submit,eye}=street();
  const reflection=eye.clone();reflection.position.x=36;
  assert.deepEqual(submit(reflection),[7]);
  assert.deepEqual(submit(),[4]);
  mesh.position.x=-512;eye.position.x=-500;
  assert.deepEqual(submit(),[5]);
  eye.rotateY(Math.PI);
  assert.deepEqual(submit(),[]);
  eye.rotateY(-Math.PI);
  assert.deepEqual(submit(),[5]);
});

test('animated and incomplete pools remain under the simulation’s control',()=>{
  const m=new InstancedMesh(new BoxGeometry(2,2,2,10,10,10),new MeshStandardMaterial(),10);
  m.name='crowd:street';prepareGLBatch(m);
  assert.equal(m.userData.filteredTrees,undefined);
  m.name='Parthenon:columns';m.count=3;prepareGLBatch(m);
  assert.equal(m.userData.filteredTrees,undefined);
});

test('animals and casts keep their live poses, colors, shadows and reflections behind walls',()=>{
  for(const name of ['animals:sheep_grazing:c2_2','animals:ox_draft','animals:dog_resting:part1:c0_0',
    'acropolis:statue-kore|marble','acropolis:gilt-urns','propylaea:wing-porticoes']){
    const {mesh,eye:camera}=street(name);
    assert.equal(mesh.userData.occludePlacements,true,name);
    assert.ok(!mesh.userData.filteredTrees);
    mesh.computeBoundingSphere();
    const worldRoot=mesh.parent,sun=worldRoot.children.find(o=>o.isDirectionalLight);
    const batchPass=createBatchPass(sun,camera),renderer={shadowMap:{enabled:true}};
    batchPass.solids.push(mesh);
    // The broad bounds span both the wall and a gap. Only the central
    // placement is in view. Lifting it reveals the whole untouched batch.
    batchPass.terrain={begin:()=>true,occluded:({center,radius})=>center.y+radius<3};
    function draw(visible,shadow=false){
      const poses=mesh.instanceMatrix.array.slice(),colors=mesh.instanceColor.array.slice();
      worldRoot.updateMatrixWorld(true);
      renderer.shadowMap.needsUpdate=shadow;
      batchPass.beforeRender(renderer,worldRoot,camera);
      assert.equal(mesh.visible,visible,name);
      batchPass.restore();
      assert.ok(mesh.visible);
      const other=camera.clone();
      other.position.x+=24;
      other.updateMatrixWorld();
      batchPass.beforeRender(renderer,worldRoot,other);
      assert.ok(mesh.visible);
      batchPass.restore();
      const total=mesh.geometry.index.count/3*9;
      assert.equal(profileFrame({camera,worldRoot,batchPass}).eyeTriangles,visible?total:0);
      assert.equal(batchPass.stats.triangles,visible?0:total);
      assert.equal(mesh.count,9);
      assert.deepEqual(mesh.instanceMatrix.array,poses);
      assert.deepEqual(mesh.instanceColor.array,colors);
    }
    draw(false);draw(true,true);draw(false);
    // Aim the sun between two animals. The full batch sphere still
    // reaches the map. Walking one animal onto its edge restores it
    // before the centre crosses the light plane, even out of view.
    sun.position.x=sun.target.position.x=30;
    Object.assign(sun.shadow.camera,{left:-3,right:3});
    sun.shadow.camera.updateProjectionMatrix();
    draw(false,true);
    assert.ok(sun.shadow.getFrustum().intersectsObject(mesh));
    mesh.setMatrixAt(6,new Matrix4().makeTranslation(25.5,0,-24));
    draw(true,true);
    draw(false);
    mesh.setMatrixAt(6,new Matrix4().makeTranslation(24,0,-24));
    draw(false,true);
    mesh.position.x=camera.position.x=-512;
    mesh.setMatrixAt(4,new Matrix4().makeTranslation(0,3,-24));
    mesh.computeBoundingSphere();
    draw(true);
    mesh.setMatrixAt(4,new Matrix4().makeTranslation(0,0,-24));
    mesh.computeBoundingSphere();
    draw(false);
    mesh.geometry=new BoxGeometry(2,7,2,10,10,10);
    mesh.computeBoundingSphere();
    draw(true);
  }
  for(const name of ['athens-fauna:reactive-pigeons-loft','animals:pigeon_flock','crowd:street','animals:contact-ao-shadows'])
    assert.ok(!street(name).mesh.userData.occludePlacements);
});

test('explicitly fixed camp rows never draw unused reserved placements',()=>{
  const m=new InstancedMesh(new BoxGeometry(2,2,2,12,12,12),new MeshStandardMaterial(),10);
  const eye=new PerspectiveCamera(25,1,.1,80);
  m.userData.staticPlacements=true;
  m.count=6;
  for(let i=0;i<10;i++)m.setMatrixAt(i,new Matrix4().makeTranslation(i<6?12*i:0,0,-24));
  prepareGLBatch(m);
  assert.ok(m.userData.filteredTrees);
  for(const x of [0,60,0]){
    eye.position.x=x;eye.updateMatrixWorld();
    m.onBeforeRender(null,null,eye);
    assert.equal(m.count,1);
    const matrix=new Matrix4();m.getMatrixAt(0,matrix);
    assert.equal(matrix.elements[12],x);
  }
});

test('a pair of street counters in one wide cell keeps only nearby wares and actual sun casters',()=>{
  const mesh=new InstancedMesh(new BoxGeometry(2,2,2,12,12,12),new MeshStandardMaterial(),2);
  mesh.name='athens-streetfront-awning-stock-produce:c1_2';
  for(let i=0;i<2;i++){
    mesh.setMatrixAt(i,new Matrix4().makeTranslation(0,0,-22-i*216));
    mesh.setColorAt(i,new Color(i,.2,.5));
  }
  mesh.castShadow=true;
  mesh.userData.streetDetailMaxDist=100;
  prepareGLBatch(mesh);
  const eye=new PerspectiveCamera(51,1,.1,800),light=new DirectionalLight(),scene=new Scene();
  scene.add(eye,light,light.target,mesh);
  light.castShadow=true;light.position.set(0,0,-198);light.target.position.set(0,0,-238);
  light.shadow.camera.far=50;light.shadow.camera.updateProjectionMatrix();
  const hook=createBatchPass(light,eye);
  hook.batches.push(mesh);
  const renderer={isWebGLRenderer:true,shadowMap:{enabled:true,autoUpdate:false,needsUpdate:false}};
  function select(n,shadow=false){
    scene.updateMatrixWorld();hook.projection.copy(eye.projectionMatrix);
    renderer.shadowMap.needsUpdate=shadow;
    hook.beforeRender(renderer,scene,eye);
    assert.equal(mesh.count,n);
    hook.restore();
  }
  select(1);assert.equal(mesh.instanceColor.getX(0),0);
  select(2,true);
  eye.position.z=-159;select(1);
  assert.equal(mesh.instanceColor.getX(0),1);
  eye.position.x=mesh.position.x=-512;select(1);
  assert.equal(mesh.instanceColor.getX(0),1);
});

test('summit casts select actual slots and follow a scan replacement without mutating the supports',()=>{
  const {mesh,eye}=street('acropolis:statue-kore|marble');
  const scene=mesh.parent,light=scene.children.find(o=>o.isDirectionalLight);
  mesh.instanceColor=null;
  mesh.computeBoundingSphere();
  const pass=createBatchPass(light,eye),source=mesh.instanceMatrix,pose=new Matrix4();
  pass.solids.push(mesh);
  pass.terrain={begin:()=>true,occluded:()=>false};
  function render(eyePositions,shadow=false,camera=eye){
    scene.updateMatrixWorld();
    camera.updateMatrixWorld();
    const before=source.array.slice();
    pass.beforeRender({shadowMap:{enabled:true,needsUpdate:shadow}},scene,camera);
    const positions=[];
    for(let i=0;i<mesh.count;i++){
      mesh.getMatrixAt(i,pose);
      positions.push(pose.elements[12]);
      assert.equal(pose.elements[13],source.array[13]);
    }
    assert.deepEqual(positions,eyePositions);
    const selected=mesh.instanceMatrix;
    pass.restore();
    assert.equal(mesh.instanceMatrix,source);
    assert.deepEqual(source.array,before);
    assert.equal(mesh.count,9);
    return selected;
  }
  const first=render([0]),version=first.version;
  assert.equal(render([0]),first);
  assert.equal(first.version,version);
  render([0,24],true);
  render([-48,-36,-24,-12,0,12,24,36,48],false,eye.clone());
  eye.position.x=-24;
  render([-24]);
  eye.position.x=0;
  eye.fov=145;eye.updateProjectionMatrix();
  render([-48,-36,-24,-12,0,12,24,36,48]);
  eye.fov=25;eye.updateProjectionMatrix();
  eye.position.x=-48;
  render([-48]);
  mesh.geometry=new BoxGeometry(1,3,1);
  for(let i=0;i<9;i++)mesh.setMatrixAt(i,pose.makeTranslation((i-4)*12,1.5,-24));
  source.needsUpdate=true;
  mesh.computeBoundingSphere();
  render([-48]);
});

test('empty fixed groups skip material setup but an offscreen bronze still casts on a fresh map',()=>{
  for(const name of ['acropolis:brazier-tripods','acropolis:brazier-bowls-theatre','athens-roadside-shop-baskets:c2_2','street-edge-stone-01:t1_1']){
    const {mesh,eye}=street(name);
    assert.ok(mesh.userData.filteredTrees);
    const scene=mesh.parent,sun=scene.children.find(o=>o.isDirectionalLight);
    const pass=createBatchPass(sun,eye);
    pass.batches.push(mesh);
    pass.terrain={begin:()=>true,occluded:()=>true};
    const renderer={isWebGLRenderer:true,shadowMap:{enabled:true}};
    scene.updateMatrixWorld();
    pass.beforeRender(renderer,scene,eye);
    // What only the sun meets is not drawn for the eye.
    assert.equal(mesh.visible,false);
    pass.restore();
    assert.ok(mesh.visible);
    renderer.shadowMap.needsUpdate=true;
    pass.beforeRender(renderer,scene,eye);
    assert.ok(mesh.visible);
    assert.equal(mesh.count,1);
    mesh.onBeforeRender(renderer,scene,eye);
    assert.equal(mesh.count,0);
    mesh.onAfterRender(renderer,scene,eye);
    assert.equal(mesh.count,1);
    pass.restore();
    pass.beforeRender(renderer,scene,eye.clone());
    assert.equal(mesh.count,1);
    pass.restore();
  }
  assert.equal(street('acropolis:brazier-flames').mesh.userData.filteredTrees,undefined);
});
