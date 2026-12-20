import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Raycaster,Vector3} from 'three/webgpu';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {buildAthensLivingTraffic} from '../src/living/living_traffic.js';
import {classifyFinish} from '../src/materials/gl-finish.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';

test('three separate rear boards, cleats and pins stay within the moving wagon',t=>{
  t.mock.method(GLTFLoader.prototype,'load',()=>{});
  const data=new Uint8Array(readFileSync(new URL('../src/data/rock-dove.bin',import.meta.url))).buffer;
  const traffic=offlineMonument(()=>buildAthensLivingTraffic({},()=>0,data));
  const carts=traffic.group.children.filter(c=>c.name.startsWith('athens-traffic:ox-cart-'));
  const cart=carts[0],body=cart.children[0];
  cart.position.set(0,0,0);
  cart.rotation.set(0,0,0);
  cart.updateMatrixWorld(true);
  const {position,color}=body.geometry.attributes;
  assert.equal(classifyFinish(body.material,body),'wood');
  assert.ok(body.material.vertexColors&&color.count===position.count);
  assert.ok(position.count/3<900);
  for(const c of carts)assert.equal(c.children[0].geometry,body.geometry);
  const probe=new Raycaster(new Vector3(),new Vector3(0,0,1),0,.17);
  function rear(x,y){
    probe.ray.origin.set(x,y,-1.22);
    return probe.intersectObject(body,false)[0]?.point.z;
  }
  for(const y of [.745,.889,1.033]){
    assert.ok(Math.abs(rear(0,y)+1.131)<.0001);
    for(const sign of [-1,1]){
      assert.ok(Math.abs(rear(sign*.62,y)+1.168)<.0001);
      assert.ok(Math.abs(rear(sign*.593,y)+1.18)<.0001);
    }
  }
  for(const y of [.817,.961])assert.equal(rear(0,y),undefined);
});
