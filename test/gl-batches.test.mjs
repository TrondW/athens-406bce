import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Color,DirectionalLight,InstancedMesh,Matrix4,MeshStandardMaterial,PerspectiveCamera,Scene} from 'three';
import {createBatchPass,prepareGLBatch} from '../src/core/gl-batches.js';

function street(){
  const mesh=new InstancedMesh(new BoxGeometry(2,2,2,10,10,10),new MeshStandardMaterial(),9);
  mesh.name='neighborhoods:arch3-wall:m2_1';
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
  return {mesh,submit,eye};
}

test('WebGL submits the eye plus offscreen sun casters before uploading arrays',()=>{
  const {submit,eye}=street();
  assert.deepEqual(submit(),[4]);
  assert.deepEqual(submit(eye,true),[4,6]);
  assert.deepEqual(submit(eye),[4]);
  eye.position.x=-12;
  assert.deepEqual(submit(eye,true),[3,6]);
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
