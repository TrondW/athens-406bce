// The batches take turns. Whatever they do, nothing that the eye sees may be
// missing from them, and no frame may have to do the work of all.
import test from 'node:test';import assert from 'node:assert/strict';
import * as T from 'three';
import {filterStaticInstances,selectForGL} from '../src/world/tree-batches.js';
import {viewRounds} from '../src/core/view-rounds.js';
import {SWAY} from '../src/core/steady-view.js';
let seed=11;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
const sun=new T.OrthographicCamera(-40,40,40,-40,.1,300);sun.position.set(-60,90,40);sun.lookAt(0,0,0);sun.updateMatrixWorld();
function town(n=40){
  const list=[],o=new T.Object3D();
  for(let k=0;k<n;k++){
    const x0=(k%8)*60-210,z0=Math.floor(k/8)*60-120;
    const at=Array.from({length:60},()=>[x0+rnd()*60,z0+rnd()*60]);
    // Every fourth place is a grove in a near and a far form.
    for(const treeTier of k%4?[null]:['near','far']){
      const m=new T.InstancedMesh(new T.BoxGeometry(1,2,1),new T.MeshStandardMaterial(),60);m.castShadow=k%3===0;if(treeTier)m.userData.treeTier=treeTier;
      at.forEach(([x,z],i)=>{o.position.set(x,1,z);o.updateMatrix();m.setMatrixAt(i,o.matrix)});m.computeBoundingSphere();m.updateMatrixWorld();
      filterStaticInstances(m,.1,m.castShadow,Infinity,m.castShadow,treeTier?at.map(()=>({detailReach:40,detailSpread:10})):undefined);
      list.push({m,at,pair:treeTier?k:null});
    }
  }
  return list;
}
function walk(list,rounds,path,frames,every=0){
  const eye=new T.PerspectiveCamera(50,16/9,.1,600),view=new T.Frustum(),clip=new T.Matrix4(),b=new T.Sphere(undefined,.6),EASE={},work=[];let seen=0;
  for(let f=0;f<frames;f++){
    const [x,z,yaw]=path(f);eye.position.set(x,1.7,z);eye.rotation.y=yaw;eye.updateMatrixWorld();
    if(!rounds.holds(eye,eye.projectionMatrix))rounds.take(eye,eye.projectionMatrix);
    view.setFromProjectionMatrix(clip.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse));
    let chosen=0,asked=0;const shadow=every&&f%every===0?sun:null;
    for(const {m} of list){
      if(!view.intersectsObject(m)&&!(shadow&&m.castShadow))continue;
      asked++;EASE.keep=rounds.keeps(m,shadow&&m.castShadow?NaN:0);if(!EASE.keep)chosen++;
      selectForGL(m,rounds.lens,shadow,rounds.lens.projectionMatrix,null,EASE);
    }
    work.push([chosen,asked]);
    const shown=new Map();
    for(const {m,at,pair} of list){
      const s=new Set();if(view.intersectsObject(m))for(let i=0;i<m.count;i++)s.add(m.instanceMatrix.array[16*i+12].toFixed(3)+','+m.instanceMatrix.array[16*i+14].toFixed(3));
      const key=pair??m,all=shown.get(key)??{at,s:new Set()};for(const v of s)all.s.add(v);shown.set(key,all);
    }
    for(const {at,s} of shown.values())for(const [x,z] of at){
      b.center.set(x,1,z);if(!view.intersectsSphere(b))continue;seen++;
      assert.ok(s.has(Math.fround(x).toFixed(3)+','+Math.fround(z).toFixed(3)),`frame ${f}: something at ${x.toFixed(1)},${z.toFixed(1)} is missing`);
    }
  }
  assert.ok(seen>frames*20,'the test saw enough: '+seen);return work;
}
const share=(work,from)=>{const s=work.slice(from).filter(w=>w[1]).map(w=>w[0]/w[1]).sort((a,b)=>a-b);return {mean:s.reduce((a,b)=>a+b)/s.length,high:s[Math.floor(s.length*.95)]}};
test('a walk, a run, turns, jumps and new sun maps leave nothing out',()=>{
  const list=town();
  walk(list,viewRounds(),f=>[-150+f*.05,0,Math.sin(f/40)*.4-1.2],240);
  walk(list,viewRounds(),f=>[-150+f*.14,Math.sin(f/20)*4,f*.05],240,7);
  walk(list,viewRounds(),f=>[f%50===49?100:-100+f*.05,20,f%30<15?0:2.5],240,11);
});
test('no frame of a walk chooses for all',()=>{
  const list=town(),a=share(walk(list,viewRounds(),f=>[-150+f*.05,0,-1.2],300),20);
  assert.ok(a.high<.55,'walking, the worst frames choose '+a.high);assert.ok(a.mean<.3,'walking, a frame chooses '+a.mean);
  const b=share(walk(list,viewRounds(),f=>[-150+f*.05,0,f*.035],300),20);
  assert.ok(b.high<.7&&b.mean<.45,'turning, frames choose '+b.mean+', the worst '+b.high);
  // A quick turn at twenty pictures a second.
  for(const way of [.1,-.1,.05]){const q=share(walk(list,viewRounds(),f=>[-150+f*.07,0,f*way],300),20);
    assert.ok(q.mean<.3&&q.high<.7,'turning quickly, frames choose '+q.mean+', the worst '+q.high)}
  // Standing still nobody chooses.
  const c=walk(list,viewRounds(),()=>[0,0,0],30);assert.equal(c.slice(10).reduce((s,w)=>s+w[0],0),0);
});
