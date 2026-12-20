import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three/webgpu';
import {buildHouseArchetypes} from '../src/city/athens_neighborhoods.js';
import {addWindowTextiles,upperBays} from '../src/city/house-window-textiles.js';
import {selectForGL} from '../src/world/tree-batches.js';
import {classifyFinish} from '../src/materials/gl-finish.js';

const houses=buildHouseArchetypes();
const types=[7,12,13,14,15,17];
const placements=houses.map((_,i)=>Array.from({length:12},(_,j)=>({
  x:-514+2*i,y:66,z:-304+3*j,rotY:i+j*.2,scaleX:.91,scaleY:1.1,scaleZ:1.05,
})));
function make(){
  const root=new T.Group();
  addWindowTextiles(root,houses,placements);
  return root;
}

test('drying rails bear on sills and shade arms bear on lintels, including courtyard windows',()=>{
  const mat=new T.MeshBasicMaterial({side:T.DoubleSide}),ray=new T.Raycaster();
  let count=0;
  for(const i of types){
    const h=houses[i],frameWood=new T.Mesh(h.wood,mat);
    const shell=['wall','wood','roof','socle','cloth'].filter(k=>h[k]).map(k=>new T.Mesh(h[k],mat));
    for(const b of upperBays(h)){
      for(const rail of b.y>4.2?[false,true]:[false]){
        const frame=new T.Matrix4().makeRotationY(b.a).setPosition(b.x,b.y+(rail?0:b.h),b.z);
        ray.ray.direction.set(0,0,-1).transformDirection(frame);
        for(const side of [-1,1]){
          ray.ray.origin.set(side*b.w*(rail?.485:.531),rail?-.068:.094,.55).applyMatrix4(frame);
          const [hit]=ray.intersectObject(frameWood);
          assert.ok(hit&&Math.abs(hit.distance-(rail?.2635:.307))<.001,'unsupported on '+i+'/'+b.k);
        }
        for(const u of [-.5,0,.5])for(const y of rail?[-.18,-.53,-.9]:[.115,-.16]){
          ray.ray.origin.set(u*b.w,y,rail?.52:.95).applyMatrix4(frame);
          const [hit]=ray.intersectObjects(shell);
          assert.ok(!hit||hit.distance>(rail?.19:y>0?.692:.095));
        }
        count++;
      }
    }
  }
  assert.ok(count>45);
});

test('two stable woven batches cull completely beyond the local terraces',()=>{
  const a=make(),b=make(),camera=new T.PerspectiveCamera(65,1.77,.1,2400);
  camera.position.set(-90,70,-330);camera.lookAt(-500,70,-330);camera.updateMatrixWorld();
  assert.equal(a.children.length,2);
  for(const mesh of a.children){
    assert.ok(mesh.count>10&&mesh.geometry.index.count/3<440);
    assert.equal(classifyFinish(mesh.material,mesh),'cloth');
    const peer=b.getObjectByName(mesh.name);
    assert.deepEqual(mesh.instanceMatrix.array,peer.instanceMatrix.array);
    assert.deepEqual(mesh.instanceColor.array,peer.instanceColor.array);
    selectForGL(mesh,camera,null);
    assert.equal(mesh.count,0);
  }
});
