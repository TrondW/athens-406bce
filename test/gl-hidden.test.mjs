import test from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry,Group,Matrix4,InstancedMesh,Mesh,MeshStandardMaterial,PerspectiveCamera} from 'three';
import {boundsOf,createSightTests} from '../src/core/gl-hidden.js';

// A card that answers two frames later. `sees` says whether a box shows.
function stage(sees){
  const root=new Group(),eye=new PerspectiveCamera(60,1,.1,5000);let now=0,open=null;
  const gl={ANY_SAMPLES_PASSED_CONSERVATIVE:1,QUERY_RESULT_AVAILABLE:2,QUERY_RESULT:3,
    createQuery:()=>({}),beginQuery(_,q){open=q},endQuery(){open.ready=now+2;open=null},
    getQueryParameter:(q,what)=>what===2?now>=q.ready:q.any};
  const renderer={getContext:()=>gl,renderBufferDirect(_c,_s,g,_m,cube){assert.equal(g,tests.hook.geometry,'three has uploaded it');open.any=sees(cube.matrixWorld)}};
  const tests=createSightTests(eye,root);
  return {root,eye,tests,add(x,z,change){const m=new Mesh(new BoxGeometry(4,4,4),new MeshStandardMaterial());m.position.set(x,0,z);change?.(m);root.add(m);return m},
    frame(sun=null){
      now++;root.updateMatrixWorld();eye.updateMatrixWorld();const hidden=[];
      tests.choose(renderer,[root.children],sun,hidden);tests.hook.onBeforeRender(renderer,null,eye);
      for(const m of hidden)m.visible=true;
      return hidden;
    }};
}

test('what no pixel shows is left out after two answers, and comes back',()=>{
  let blocked=true;
  const s=stage(()=>!blocked),far=s.add(0,-300),near=s.add(5,-20),live=s.add(0,-310,m=>{m.userData.role={moves:'doves'}});
  assert.deepEqual(s.frame(),[]);
  let hidden;for(let i=0;i<8;i++)hidden=s.frame();
  assert.deepEqual(hidden,[far]);
  assert.ok(near.visible&&live.visible);
  blocked=false;for(let i=0;i<8;i++)hidden=s.frame();
  assert.deepEqual(hidden,[]);
});

test('an old answer is not trusted after a jump or a turn towards the unseen half',()=>{
  const s=stage(()=>false);s.add(0,-300);const edge=s.add(174,-300);
  let hidden;for(let i=0;i<10;i++)hidden=s.frame();
  assert.ok(hidden.includes(edge));
  s.eye.rotation.y=-.1;assert.ok(!s.frame().includes(edge),'only part of it was in the picture');
  for(let i=0;i<10;i++)hidden=s.frame();
  assert.equal(hidden.length,2);
  s.eye.position.x=40;assert.deepEqual(s.frame(),[]);
});

test('casters in the sun’s map stay, and a shifted world changes nothing',()=>{
  const s=stage(()=>false),far=s.add(0,-300);
  for(let i=0;i<10;i++)assert.deepEqual(s.frame({intersectsBox:()=>true}),[]);
  let hidden;for(let i=0;i<10;i++)hidden=s.frame();
  assert.deepEqual(hidden,[far]);
  s.root.position.x-=512;s.eye.position.x-=512;
  assert.deepEqual(s.frame(),[far]);
});

test('boxes hold the whole of a thing',()=>{
  const m=new Mesh(new BoxGeometry(2,6,2));m.position.set(10,3,0);m.updateMatrixWorld();
  const b=boundsOf(m);assert.ok(b.min.y<=0&&b.max.y>=6&&b.max.x>=11);
  assert.equal(boundsOf(new InstancedMesh(new BoxGeometry(),undefined,3)),null);
});
