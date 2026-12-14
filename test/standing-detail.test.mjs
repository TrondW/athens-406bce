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
  skin.name='citizens:agora:'+slot;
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
