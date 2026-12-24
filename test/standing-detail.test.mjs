import {declareRole} from '../src/core/roles.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,existsSync} from 'node:fs';
import * as T from 'three/webgpu';
import {standingParts} from '../pipeline/standing-detail.mjs';
import {crc32} from '../src/living/portrait.js';
import {readStanding,readSeats,standingDetail} from '../src/living/seated-detail.js';

const bytes=readFileSync(new URL('../src/data/standing-distance.bin',import.meta.url));
const rows=readStanding(bytes);
test('the Blender crowd bake matches the dressed pose and preserves vertex data',()=>{
  const poses=new Map();
  assert.equal(rows.size,24);
  for(const [key,{vertices,faces,geometry:g,signature}] of rows){
    const [name,slot]=key.split('/');
    assert.match(slot,/^mat_(skin|hair|leather|beard)$/);
    const {position:p,color:c,normal:n,uv}=g.attributes;
    for(const a of [c,n,uv])assert.equal(a.count,p.count);
    assert.ok(g.index.count<3*faces*.6);
    assert.ok(g.boundingBox.min.y>-.03 && g.boundingBox.max.y<2.2);
    for(let i=0;i<n.count;i++)assert.ok(Math.abs(Math.hypot(n.getX(i),n.getY(i),n.getZ(i))-1)<.001,key);
    if(!existsSync(new URL('../external_assets/scans/citizens/'+name+'.glb',import.meta.url)))continue;
    if(!poses.has(name))poses.set(name,standingParts(name));
    const {geometry}=poses.get(name).find(p=>p.slotName===slot);
    assert.equal(geometry.index.count,3*faces);
    assert.equal(geometry.attributes.position.count,vertices);
    assert.equal(crc32(geometry.attributes.position),signature,key);
  }
  assert.throws(()=>readSeats(bytes));
  assert.throws(()=>readStanding(bytes.subarray(0,-1)));
});

test('a closer walker, a longer lens or a stale bake restores the original body',()=>{
  const key='citizen_sophocles', slot='mat_skin';
  const src=new T.BoxGeometry(),pos=src.attributes.position;
  const motion=new T.InstancedBufferAttribute(new Float32Array(8),4);
  src.setAttribute('aCitMotion',motion);
  const batch=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),2);
  const skin=new T.InstancedMesh(src,new T.MeshBasicMaterial(),2);
  skin.name='citizens:agora:'+slot;declareRole(skin,{moves:'walker'});
  batch.userData._pbrSiblings=[skin];
  const r={geometry:rows.get(key+'/'+slot).geometry,signature:crc32(pos),vertices:pos.count,faces:src.index.count/3};
  const fixture=new Map([[key+'/'+slot,r]]);
  const camera=new T.PerspectiveCamera(56,16/9);
  const move=z=>batch.setMatrixAt(1,new T.Matrix4().makeTranslation(0,0,z));
  const choose=standingDetail(batch,fixture,key);
  const place=z=>choose(0,0,z,camera,810);
  move(-74);
  place(34);
  assert.notEqual(skin.geometry,src);
  assert.equal(skin.geometry.attributes.aCitMotion,motion);
  move(22);
  place(34);
  assert.equal(skin.geometry,src);
  batch.count=1;
  place(34);
  assert.notEqual(skin.geometry,src);
  camera.zoom=2;camera.updateProjectionMatrix();place(34);
  assert.equal(skin.geometry,src);
  r.signature^=1;
  standingDetail(batch,fixture,key)(0,0,100,camera,810);
  assert.equal(skin.geometry,src);
});

test('two ranks at the same stall keep their own skin tone, motion and lens history',async()=>{
  const {StreetBatch}=await import('../src/living/street-batch.js');
  const {prepareGLBatch,createBatchPass}=await import('../src/core/gl-batches.js');
  const size=12,group=new T.Group(),material=new T.MeshStandardMaterial();
  const camera=new T.PerspectiveCamera(56,16/9,.1,200);
  const master=new T.InstancedMesh(new T.BoxGeometry(),material,size);
  master.name='citizens:agora-sophocles';declareRole(master,{moves:'walker'});
  master.boundingSphere=new T.Sphere(new T.Vector3(0,1,-40),55);
  master.userData.streetDetailMaxDist=135;
  const full=new T.BoxGeometry(),key='citizen_sophocles',slot='mat_skin';
  const skin=new T.InstancedMesh(full,material,size);
  skin.name=master.name+':'+slot;
  skin.instanceMatrix=master.instanceMatrix;
  skin.userData.streetDetailMaxDist=135;
  group.add(master,skin);
  master.userData._pbrSiblings=[skin];
  function make(name,width){
    const a=new T.InstancedBufferAttribute(new Float32Array(size*width),width);
    for(let i=0;i<a.count;i++)a.setX(i,i+.5);
    full.setAttribute(name,a);
    return a;
  }
  const motion=make('aCitMotion',4);
  const draw=new StreetBatch(master,motion,['aCitChiton','aCitHim','aCitSkin','aCitHair'].map(k=>make(k,3)));
  const p=full.attributes.position;
  const item={...rows.get(key+'/'+slot),vertices:p.count,faces:full.index.count/3,signature:crc32(p)};
  const choose=standingDetail(master,new Map([[key+'/'+slot,item]]),key,draw.order);
  const far=group.children.find(m=>m!==skin&&m!==master);
  assert.equal(far.userData.streamingSphere,master.userData.streamingSphere);
  assert.equal(far.userData.streetDetailMaxDist,135);
  const put=(i,z,x=0)=>new T.Matrix4().makeTranslation(x,i*.01,-z).toArray(draw.poses,i*16);
  for(let i=0;i<size;i++)put(i,i%4===0?9:55);
  const inspect=()=>{
    draw.changed=true;
    draw.draw(null);
    const source=master.instanceMatrix.array.slice();
    choose(0,0,0,camera,810);
    assert.deepEqual(source,master.instanceMatrix.array);
    const ids=new Set(),nearest=[];
    for(const m of [skin,far]){
      if(m.count)assert.equal(m.boundingSphere,master.boundingSphere);
      for(let i=0;i<m.count;i++){
        const id=Math.round(m.instanceMatrix.array[i*16+13]*100);
        assert.ok(!ids.has(id));
        ids.add(id);
        for(const [name,a] of Object.entries(m.geometry.attributes))
          if(name.startsWith('aCit'))assert.equal(a.getX(i),id+.5);
        if(m.geometry.index===full.index)nearest.push(id);
        else assert.equal(m.geometry.index,item.geometry.index);
      }
    }
    assert.equal(ids.size,master.count);
    return nearest;
  };
  assert.deepEqual(inspect(),[0,4,8]);
  assert.equal(far.count,9);
  // The same screen size retains full detail for a previously nearer
  // actor and distant detail for another, even after a slot disappears.
  put(4,24);put(5,24);draw.poses.fill(0,0,16);
  assert.deepEqual(inspect(),[4,8]);
  put(4,75);put(5,12);put(6,67,160);
  assert.deepEqual(inspect(),[5,8]);
  const pass=createBatchPass(new T.DirectionalLight(),camera);
  for(const m of [skin,far]){prepareGLBatch(m);pass.solids.push(m);}
  const before=far.instanceMatrix;
  group.updateMatrixWorld();camera.updateMatrixWorld();
  pass.beforeRender({shadowMap:{enabled:false},domElement:{height:810}},group,camera);
  assert.equal(far.count,8);
  for(let i=0;i<far.count;i++){
    const k=Math.round(far.instanceMatrix.array[i*16+13]*100);
    assert.notEqual(k,6);
    assert.equal(far.geometry.attributes.aCitSkin.getX(i),k+.5);
  }
  pass.restore();
  assert.equal(far.count,9);
  assert.equal(far.instanceMatrix,before);
  camera.zoom=4;camera.updateProjectionMatrix();
  assert.equal(inspect().length,11);
  assert.equal(far.count,0);
  assert.equal(skin.instanceMatrix,master.instanceMatrix);
  assert.equal(skin.geometry,full);
  camera.zoom=1;camera.updateProjectionMatrix();
  for(let i=0;i<size;i++)put(i,70);
  assert.deepEqual(inspect(),[]);
  assert.equal(far.count,0);
  assert.equal(skin.instanceMatrix,master.instanceMatrix);
  put(1,6);
  assert.deepEqual(inspect(),[1]);
  draw.poses.fill(0);
  assert.deepEqual(inspect(),[]);
  assert.equal(far.count+skin.count,0);
});

test('the streamer waits for market skin draws even if the standing bake arrives last',async t=>{
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const {waitForCitizenScans}=await import('../src/living/crowds.js');
  const {loadStanding}=await import('../src/living/seated-detail.js');
  t.mock.method(GLTFLoader.prototype,'load',(_url,_load,_progress,fail)=>fail());
  let release;
  const pending=new Promise(resolve=>{release=resolve;});
  t.mock.method(globalThis,'fetch',()=>pending);
  let mounted=false,indexed=false;
  const scan=waitForCitizenScans().then(()=>{indexed=true;assert.ok(mounted);});
  const mount=loadStanding().then(data=>{assert.equal(data.size,24);mounted=true;});
  await new Promise(resolve=>setImmediate(resolve));
  assert.equal(indexed,false);
  release(new Response(bytes));
  await Promise.all([mount,scan]);
  assert.ok(indexed);
});

test('a missing standing bake resolves with the full street scans still in use',async t=>{
  const {loadStanding}=await import('../src/living/seated-detail.js?missing');
  const warn=t.mock.method(console,'warn',()=>{});
  t.mock.method(globalThis,'fetch',async()=>new Response(null,{status:404}));
  assert.equal(await loadStanding(),null);
  assert.equal(warn.mock.callCount(),1);
  assert.match(warn.mock.calls[0].arguments[0],/original standing models/);
});
