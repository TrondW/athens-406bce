import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DirectionalLight,PerspectiveCamera,Scene,ShaderLib,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {buildAthensLivingTraffic} from '../src/living/living_traffic.js';
import {doveAnimation} from '../src/living/flock.js';
import {createBatchPass,prepareGLBatch} from '../src/core/gl-batches.js';
import {attachBouncedLight} from '../src/core/gl-irradiance.js';
import {createGLFinishes} from '../src/materials/gl-finish.js';

function flock(t){
  const bytes=new Uint8Array(readFileSync(new URL('../src/data/rock-dove.bin',import.meta.url)));
  t.mock.method(GLTFLoader.prototype,'load',()=>{});
  globalThis.document={createElement:()=>({getContext:()=>null})};
  globalThis.Image=class{};
  const traffic=buildAthensLivingTraffic({},()=>0,bytes.buffer);
  delete globalThis.document;
  delete globalThis.Image;
  const meshes=traffic.group.children.filter(o=>o.name.startsWith('athens-fauna:reactive-pigeons-'));
  const [body,wing]=meshes;
  const {pose,transforms}=doveAnimation.get(body),{beat}=doveAnimation.get(wing);
  const colors=body.instanceColor;
  assert.equal(body.instanceMatrix,wing.instanceMatrix);
  assert.equal(body.count,48);
  assert.ok(body.material.positionNode&&wing.material.positionNode);
  const finishes=createGLFinishes({pbr:null});
  for(const m of meshes){
    m.material=finishes.convert(m.material,m);
    attachBouncedLight(m.material,{});
    prepareGLBatch(m);
    assert.equal(m.userData.filteredTrees,true);
  }
  const eye=new PerspectiveCamera(48,16/9,.1,1000),light=new DirectionalLight(),scene=new Scene();
  eye.position.set(-332,2,-400);
  light.castShadow=true;
  light.position.set(222,10,46);light.target.position.set(222,0,46);
  scene.add(light,light.target,traffic.group,eye);
  const hook=createBatchPass(light,eye);
  hook.batches.push(...meshes);
  function submit(camera=eye,shadow=false){
    scene.updateMatrixWorld();camera.updateMatrixWorld();
    hook.beforeRender({shadowMap:{enabled:true,needsUpdate:shadow}},scene,camera);
    hook.restore();
    for(const m of meshes)for(let j=0;j<m.count;j++){
      const row=m.instanceMatrix.array.subarray(16*j,16*j+16);
      const k=transforms.array.indexOf(row[12]);
      assert.equal(k%16,12);
      const i=(k-12)/16;
      assert.deepEqual(row,transforms.array.subarray(16*i,16*i+16));
      assert.equal(m.instanceColor.getX(j),colors.getX(i));
      const state=m.geometry.attributes.dovePose;
      assert.equal(state.getX(j),m===wing?pose.getY(i):pose.getX(i));
      assert.equal(state.getY(j),m===wing?beat.getX(i):pose.getY(i));
    }
    return [body.count,wing.count];
  }
  return {traffic,body,wing,pose,transforms,eye,submit};
}

test('the GL eye, directional light and reflection select current birds without mutating the flock',t=>{
  const {traffic,transforms,eye,submit}=flock(t);
  const before=transforms.array.slice();
  assert.deepEqual(submit(),[24,0]);
  const reverse=eye.clone();reverse.rotateY(Math.PI);
  assert.deepEqual(submit(reverse),[8,0]); // Distant Parthenon terrace
  reverse.far=80;reverse.updateProjectionMatrix();
  assert.deepEqual(submit(reverse),[0,0]);
  const reflected=eye.clone();reflected.position.set(222,2,67);
  assert.deepEqual(submit(reflected),[10,0]);
  assert.deepEqual(submit(eye,true),[31,0]);
  traffic.group.position.x=-512;eye.position.x-=512;
  assert.deepEqual(submit(),[24,0]);
  assert.deepEqual(transforms.array,before);
});

test('the player startles a single bird, feathers spread and fold again after landing',t=>{
  const {traffic,pose,transforms,submit}=flock(t);
  const feet=new Vector3().fromArray(transforms.array,12);
  assert.deepEqual(submit(),[24,0]);
  traffic.update(.03,.03,feet,true);
  assert.deepEqual(submit(),[24,1]);
  assert.ok(pose.getY(0)>0&&pose.getY(0)<1);
  for(let i=1;i<=16;i++)traffic.update(.08*i,.08);
  assert.equal(pose.getY(0),1);
  assert.ok(transforms.array[13]>3);
  assert.equal(submit()[1],1);
  for(let i=17;i<=36;i++)traffic.update(.08*i,.08);
  assert.equal(submit()[1],0);
  assert.equal(transforms.array[13],0);
  assert.ok(pose.array.some((x,i)=>i%4===0&&x>0));
});

test('the lit and shadow shaders share dove deformation before instancing and preserve GI',t=>{
  const {body,wing}=flock(t);
  const keys=new Set();
  for(const m of [body,wing])for(const material of [m.material,m.customDepthMaterial]){
    const depth=material.isMeshDepthMaterial;
    const shader={...(depth?ShaderLib.depth:ShaderLib.standard),uniforms:{}};
    material.onBeforeCompile(shader,{});
    const v=shader.vertexShader;
    assert.match(v,/attribute vec2 dovePose/);
    const at=v.indexOf(m===body?'transformed+=feed*dovePose.x+flight*dovePose.y':'transformed=mix(vec3(0.,.108,0.),openWing,dovePose.x)');
    assert.ok(at>v.indexOf('#include <begin_vertex>')&&at<v.indexOf('#include <project_vertex>'));
    if(!depth){
      assert.match(v,m===body?/objectNormal=mix\(objectNormal,feedNormal/:/objectNormal.xy=mat2/);
      assert.match(shader.fragmentShader,/agBounce/);
    }
    keys.add(material.customProgramCacheKey());
  }
  assert.equal(keys.size,4);
  const {normal,feedNormal,flightNormal}=body.geometry.attributes;
  for(const a of [feedNormal,flightNormal])for(let i=0;i<normal.count;i++){
    const n=new Vector3().fromBufferAttribute(a,i);
    assert.ok(Math.abs(n.length()-1)<.01);
    assert.ok(n.dot(new Vector3().fromBufferAttribute(normal,i))>-.95);
  }
});
