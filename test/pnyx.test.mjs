import {before,test} from 'node:test';
import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import {Vector3,Raycaster} from 'three';
import {buildPnyxPhase1} from '../src/world/athens_monuments.js';
import {buildPnyx,pnyxPlan} from '../src/arch/pnyx.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';

let assembly,walk,ground,p;
const world=new AthensCollisionWorld();
const at=(x,z)=>assembly.localToWorld(new Vector3(x,0,z));
const level=(x,z)=>{
  const q=at(x,z);
  return walk(q.x,q.z)-q.y;
};
const hit=(x,z,y)=>{
  const q=at(x,z);
  return world.resolveCapsule(q.x,q.z,q.y+y).hitTag;
};

before(async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
    p=pnyxPlan(heightAt);
    assembly=offlineMonument(buildPnyxPhase1);
    assembly.updateMatrixWorld(true);
    world.populateMonumentsAndProps();
    walk=buildAthensCrowds(null,{monuments:assembly},{people:false}).walkableHeightAt;
    ground=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  }finally{
    if(fetch===undefined)delete globalThis.fetch;
    else globalThis.fetch=fetch;
  }
});

test('first assembly has a straight central wall and two 11 m returns bending uphill',()=>{
  assert.deepEqual(p.runs.map(r=>r.length),[11,56,11]);
  for(const [i,run] of p.runs.entries()){
    const angle=run.yaw*180/Math.PI;
    assert.ok(Math.abs(angle-(i-1)*60)<.001);
    for(const sign of [-1,1]){
      const [x,z]=p.point(run,sign*run.length/2);
      assert.ok(Math.abs(z-p.edge(x))<.001);
    }
  }
  assert.ok(!assembly.getObjectByName('pnyx:rock-cut-bema'));
  assert.ok(!assembly.getObjectByName('pnyx:bema-tripods'));
  assert.ok(assembly.getObjectByName('pnyx:analemma'));
  assert.equal(hit(0,p.wall,p.ground(0,p.wall)),'monument:pnyx-wall');
});

test('the speaker can approach the low platform from the wings or cross it without a drop',()=>{
  for(const x of [-1.96,-.87,0,.87,1.96]){
    let prev=level(x,5);
    for(let z=5;z<=21.5;z+=.046){
      const y=level(x,z);
      assert.ok(Math.abs(y-prev)<.183,'height change '+(y-prev)+' at '+x+', '+z);
      assert.equal(hit(x,z,y),null);
      prev=y;
    }
  }
  let last=level(-28,17.4);
  for(let x=-28;x<=28;x+=.049){
    const y=level(x,17.4);
    assert.ok(Math.abs(y-last)<.183,'height change at '+x);
    assert.equal(hit(x,17.4,y),null);
    last=y;
  }
  assert.ok(Math.abs(level(0,18.7)-p.floor-2*p.bema.step)<.001);
});

test('wing approaches stay open and audience ground stays free of seating',()=>{
  for(const x of [-31,-28,-15,-9,9,15,28,31]){
    let prev=level(x,3);
    for(let z=3;z<=p.edge(x)-.62;z+=.1){
      const y=level(x,z),q=at(x,z);
      assert.ok(Math.abs(y-prev)<.09);
      assert.equal(hit(x,z,y),null);
      assert.ok(y+q.y-ground(q.x,q.z)>-.016);
      prev=y;
    }
  }
  for(const b of p.benches){
    assert.equal(hit(b.x,b.z,p.floor),'monument:pnyx-bench');
    assert.ok(Math.abs(p.soil(b.x,b.z)-p.floor)<.002);
  }
});

test('the light bake and runtime share the same local meshes and the jug stands on the bench',()=>{
  const {mb}=buildPnyx(heightAt);
  for(const [key,batch] of Object.entries(mb)){
    const name={limestone:'analemma',rock:'verge-rock',clay:'pottery',wax:'black-gloss-and-wax'}[key]??key;
    const mesh=assembly.getObjectByName('pnyx:'+name);
    const {position}=mesh.geometry.attributes;
    assert.deepEqual(position.array,batch.P.array,key);
    assert.ok(position.array.every(Number.isFinite),key);
  }
  const jug=assembly.getObjectByName('pnyx:pottery');
  jug.geometry.computeBoundingBox();
  const bottom=jug.geometry.boundingBox.min.y;
  assert.ok(Math.abs(bottom-p.floor-.469)<.001);
});

test('the uphill face of the uppermost stones closes the gap above the earth fill',()=>{
  const wall=assembly.getObjectByName('pnyx:analemma');
  const direction=at(0,1).sub(at(0,0)).normalize();
  let hits=0;
  for(let i=-50;i<=50;i++){
    const x=i*.105;
    const origin=at(x,p.wall-1);
    origin.y+=p.floor+.05;
    const ray=new Raycaster(origin,direction,0,.85);
    if(ray.intersectObject(wall).length)hits++;
  }
  // A few of the rays fall into the narrow joints between blocks.
  assert.ok(hits>93,'only '+hits+' of 101 rays met a stone back');
});
