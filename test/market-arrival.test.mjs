import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PerspectiveCamera,Vector3} from 'three/webgpu';
import {copyistStand,jarVisit,marketArrival} from '../src/living/market-arrival.js';
import {speaker} from '../src/living/song.js';
import {cameras} from '../tools/city-views.mjs';

const damon={...copyistStand,id:'damon',y:0,head:1.62};
const residents=new Map([[damon.id,damon]]);
const lane={raycastCameraArm:()=>1};
const jar=new Vector3(221.995,1.14,59.99);

function cameraAt([x,z,yaw,pitch],aspect=16/9){
  const camera=new PerspectiveCamera(56,aspect,.05,3500);
  camera.position.set(x,1.62,z);
  camera.rotation.set(pitch,yaw,0,'YXZ');
  camera.updateMatrixWorld();
  return camera;
}

test('Damon is in frame and within speaking range, with the jar visible to his left',()=>{
  for(const aspect of [9/19.5,9/16,1,4/3,16/9,21/9]){
    const camera=cameraAt(marketArrival(aspect),aspect);
    const head=new Vector3(damon.x,damon.head,damon.z).project(camera);
    const pot=jar.clone().project(camera);
    assert.ok(head.x>0 && head.x<.88 && Math.abs(head.y)<.8);
    assert.ok(Math.abs(pot.x)<.93 && Math.abs(pot.y)<.9);
    assert.ok(head.x-pot.x>.13*16/9/aspect);
    assert.equal(speaker(residents,camera.position,camera.getWorldDirection(new Vector3()),lane),damon);
  }
  for(const pose of [cameras.portrait,cameras.damon,cameras.street]){
    const camera=cameraAt(pose);
    assert.equal(speaker(residents,camera.position,camera.getWorldDirection(new Vector3()),lane),damon);
  }
  assert.deepEqual(cameras.opening,marketArrival());
  assert.deepEqual(cameras.conversation,marketArrival());
});

test('the journal returns to the same clear view used to inspect the jar',()=>{
  const camera=cameraAt(jarVisit);
  const direction=jar.clone().sub(camera.position).normalize();
  assert.ok(direction.dot(camera.getWorldDirection(new Vector3()))>.99);
  assert.deepEqual(cameras.jar,jarVisit);
  assert.deepEqual(cameras.hydria,jarVisit);
});
