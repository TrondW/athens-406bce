import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,InstancedMesh,Matrix4,MeshBasicMaterial,PerspectiveCamera} from 'three/webgpu';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {distantTwin,farWoodwork} from '../src/city/far-woodwork.js';
import {filterStaticInstances} from '../src/world/tree-batches.js';

const door=new BoxGeometry(1.2,2.3,.09),tail=()=>new BoxGeometry(.1,.1,.5).translate(0,3,0);
const wood=mergeGeometries([door,tail(),tail().translate(.4,0,0),tail().translate(.8,0,0)]);

test('distant woodwork keeps the door and drops the rafter tails',()=>{
  const far=farWoodwork(wood);
  assert.equal(far.index.count/3,12);
  far.computeBoundingBox();
  assert.ok(far.boundingBox.max.y<1.2);
  assert.equal(farWoodwork(door),null);
});

test('each house is drawn by exactly one of the pair at every distance',()=>{
  const near=new InstancedMesh(wood,new MeshBasicMaterial(),40),m=new Matrix4();
  for(let i=0;i<40;i++)near.setMatrixAt(i,m.makeTranslation((i%5)*2,0,-20-i*6));
  near.computeBoundingSphere();
  const far=distantTwin(near,farWoodwork(wood));
  for(const o of [near,far]){filterStaticInstances(o,2);o.updateMatrixWorld()}
  const camera=new PerspectiveCamera(90,2,.1,1000);let changed=0;
  for(let z=10;z>-60;z-=3){
    camera.position.set(4,2,z+40);camera.updateMatrixWorld();
    const seen=[near,far].map(o=>{o.onBeforeRender(null,null,camera);return Array.from({length:o.count},(_,i)=>o.instanceMatrix.array[i*16+14])});
    assert.equal(seen.flat().length,40);
    assert.equal(new Set(seen.flat()).size,40);
    assert.ok(Math.min(...seen[1])<=Math.min(...seen[0]));changed+=seen[1].length;
  }
  assert.ok(changed>0);
});
