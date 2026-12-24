// The eye, the sun and a reflection share the batches of the city, but not
// their lists: none of them may undo what another has chosen and sent.
import test from 'node:test';import assert from 'node:assert/strict';
import * as T from 'three';
import {filterStaticInstances,selectForGL} from '../src/world/tree-batches.js';

function field(caster){
  const n=900,m=new T.InstancedMesh(new T.BoxGeometry(1,2,1),new T.MeshStandardMaterial(),n),o=new T.Object3D(),c=new T.Color();m.castShadow=caster;
  for(let i=0;i<n;i++){o.position.set((i%30)*8-116,1,Math.floor(i/30)*8-116);o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,c.setHSL(i/n,.5,.5))}
  m.computeBoundingSphere();m.updateMatrixWorld();filterStaticInstances(m,.2,caster,Infinity,caster);return m;
}
const look=(x,z,a)=>{const c=new T.PerspectiveCamera(55,16/9,.1,400);c.position.set(x,2,z);c.rotation.y=a;c.updateMatrixWorld();return c};
const places=m=>{const s=new Set();for(let i=0;i<m.count;i++)s.add(m.instanceMatrix.array[16*i+12]+','+m.instanceMatrix.array[16*i+14]);return s};

test('a reflection packs its own list and leaves the eye’s alone',()=>{
  const m=field(false),plain=field(false),eye=look(0,0,.3),mirror=look(10,-20,2.4);mirror.userData.reach=60;
  selectForGL(m,eye,null,eye.projectionMatrix,null,{});
  const list=m.instanceMatrix,colours=m.instanceColor,seen=places(m),count=m.count,version=list.version;assert.ok(count>20);
  const lent=selectForGL(m,mirror,null,mirror.projectionMatrix,null,{mirror:true});
  assert.notEqual(m.instanceMatrix,list);assert.notEqual(m.instanceColor,colours);
  selectForGL(plain,mirror,null,mirror.projectionMatrix,null);
  assert.deepEqual(places(m),places(plain),'the same copies as a list made for it alone');
  assert.ok(m.instanceMatrix.count<900/2,'a small list');
  // Colours travel with their copies.
  for(let i=0;i<m.count;i++)for(let k=0;k<3;k++)assert.equal(m.instanceColor.array[3*i+k],plain.instanceColor.array[3*i+k]);
  const sent=m.instanceMatrix.version;lent.back();
  assert.equal(m.instanceMatrix,list);assert.equal(m.instanceColor,colours);assert.equal(m.count,count);assert.deepEqual(places(m),seen);
  selectForGL(m,eye,null,eye.projectionMatrix,null,{});assert.equal(list.version,version,'nothing is sent again');
  const again=selectForGL(m,mirror,null,mirror.projectionMatrix,null,{mirror:true});assert.equal(m.instanceMatrix.version,sent,'nor for the reflection');again.back();
  // Nothing in sight: the pass leaves the batch out.
  assert.equal(selectForGL(m,look(4000,0,0),null,mirror.projectionMatrix,null,{mirror:true}),null);assert.equal(m.instanceMatrix,list);
});

test('a frame without a new sun map keeps the casters of the last one',()=>{
  const m=field(true),eye=look(0,0,.3),sun=new T.OrthographicCamera(-40,40,40,-40,.1,300);sun.position.set(-60,90,40);sun.lookAt(0,0,0);sun.updateMatrixWorld();
  selectForGL(m,eye,sun,eye.projectionMatrix,null,{});const both=m.count,version=m.instanceMatrix.version,all=places(m);
  for(let i=0;i<4;i++){selectForGL(m,eye,i%2?sun:null,eye.projectionMatrix,null,{});assert.equal(m.instanceMatrix.version,version)}
  assert.equal(m.count,both);
  // Another view starts afresh, and what the eye sees is always there.
  const other=look(3,5,1.9);selectForGL(m,other,null,other.projectionMatrix,null,{});const now=places(m);assert.ok(m.count<both);
  const plain=field(true);selectForGL(plain,other,null,other.projectionMatrix,null);assert.deepEqual(now,places(plain));
  selectForGL(plain,eye,null,eye.projectionMatrix,null);for(const k of places(plain))assert.ok(all.has(k));
});
