import test,{before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Matrix4,PerspectiveCamera,Raycaster,Vector3} from 'three/webgpu';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildArchaicDionysus} from '../src/arch/dionysos-temple.js';
import {archaicDionysusPlan} from '../src/arch/dionysos-temple-plan.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {StreetWalkerController} from '../src/core/walker_controller.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {festivalPaths} from '../src/arch/dionysos-stone.js';
import {stairStore} from '../src/arch/dionysos-court.js';
import {statueSites} from '../src/sculpt/gallery.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
let p,temple,world,walk;
before(async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  temple=offlineMonument(()=>buildArchaicDionysus(heightAt));
  p=archaicDionysusPlan(heightAt);
  world=new AthensCollisionWorld();
  world.populateMonumentsAndProps({animals:false});
  const crowd=buildAthensCrowds(null,{monuments:temple},{people:false,animals:false});
  world.populateStreetObstacles(crowd.group.userData.streetObstacleColliders);
  walk=crowd.walkableHeightAt;
});
const part=key=>temple.getObjectByName(temple.name+':'+key);

test('the Archaic shrine has a limestone bed, poros walls and two Doric shafts between projecting antae',()=>{
  const s=MONUMENTS_406BCE.dionysus_sanctuary;
  assert.match(s.completed,/480 BCE/);
  assert.deepEqual([s.W,s.L,s.bearingDeg],[8,13.5,90]);
  assert.deepEqual(s.enu,[107.02,160.77]);
  assert.equal(part('limestone').material.name,'stone:limestone');
  assert.equal(part('poros').material.name,'stone:poros');
  assert.equal(part('columns').count,2);
  const m=new Matrix4();
  for(const [i,u] of p.columns.entries()){
    part('columns').getMatrixAt(i,m);
    assert.ok(Math.abs(u)<p.ax&&Math.abs(m.elements[12]-u)<.001);
    assert.ok(Math.abs(m.elements[14]-p.end)<.001);
    // Approach the fluting from the aisle. At its exact centre a
    // cylinder can push the probe outward into a neighbouring cheek.
    assert.match(world.resolveCapsule(...p.point(u-Math.sign(u)*.6,p.end),p.floor).hitTag,/dionysus-column/);
  }
  const shot=(u,v,rise=1.4)=>{
    const [x,z]=p.point(u,v);
    return new Raycaster(new Vector3(x,p.floor+rise,z),new Vector3(-1,0,0),0,15);
  };
  for(const side of [-1,1]){
    const [hit]=shot(p.ax*side,9).intersectObject(part('poros'));
    assert.ok(hit.distance<3);
    assert.match(world.resolveCapsule(...p.point(p.ax*side,p.end),p.floor).hitTag,/dionysus-/);
  }
  // The leaves stand open. A low gate closes the doorway, and above it
  // a visitor sees the image of the god.
  const [gate]=shot(0,9,.55).intersectObject(temple,true);
  assert.match(gate.object.name,/cult-room/);
  assert.ok(gate.distance>5.6&&gate.distance<6.2);
  const image=statueSites().find(s=>s.figure==='xoanon'),base=image.parent.localToWorld(new Vector3(image.x,image.y,image.z));
  const [back]=shot(0,9,1.7).intersectObject(temple,true),room=Math.hypot(back.point.x-base.x,back.point.z-base.z);
  assert.ok(room>.6&&room<2.2&&Math.abs(base.y-p.floor-.79)<.01,'on its base before the back wall '+room);
});

test('both ways from the east court pass through the porch to a closed inner room',()=>{
  const {stair}=p;
  const path=festivalPaths.find(a=>Math.hypot(a.pts[0][0]-p.x-stair.toe,a.pts[0][1]-p.z)<.3);
  assert.ok(path);
  for(const [x,z] of stairStore())assert.ok(z-p.z>stair.width/2+1.8);
  for(const sign of [-1,1])for(const u of [-.28,0,.28]){
    let last;
    for(let j=0;j<=170;j++){
      const v=sign>0?4+j*.05:12.5-j*.05;
      const [x,z]=p.point(u,v),y=walk(x,z);
      if(last!==undefined)assert.ok(Math.abs(last-y)<.212,'abrupt rise at '+[x,z]);
      assert.equal(world.resolveCapsule(x,z,y).hitTag,null);
      if(v<p.L/2-.2)assert.ok(Math.abs(y-p.floor)<.02);
      last=y;
    }
  }
  assert.equal(world.resolveCapsule(...p.point(0,p.porchZ),p.floor).hitTag,'monument:dionysus-cella');
});

test('a walking visitor ascends the east steps, turns on the porch and returns to the court',()=>{
  class Visitor extends StreetWalkerController {
    _bindEvents(){} // Use the normal key-state polling without a DOM.
  }
  const engine={camera:new PerspectiveCamera(),floatingOrigin:{worldToLocalXZ:(x,z)=>[x,z]},setViewMode(){}};
  const visitor=new Visitor(engine,{target:new Vector3()},{collisionWorld:world,getWalkableY:walk,showAvatar:false});
  const start=p.point(0,12.5),porch=p.point(0,4.45);
  visitor.enterAt(...start,Math.PI/2);
  visitor.keys.add('w');
  visitor.keys.add('alt');
  for(const target of [porch,start]){
    let distance=Infinity;
    for(let j=0;j<600&&distance>.08;j++){
      const {x,z}=visitor.worldPos;
      visitor.yaw=Math.atan2(x-target[0],z-target[1]);
      visitor.update(1/60);
      assert.equal(visitor.lastCollision.hitCount,0,'obstruction at '+[x,z]);
      assert.ok(visitor._isGrounded,'airborne at '+[x,z]);
      distance=Math.hypot(visitor.worldPos.x-target[0],visitor.worldPos.z-target[1]);
    }
    assert.ok(distance<=.08,'missed '+target);
    assert.ok(Math.abs(visitor._feetY-walk(...target))<.05,'height at '+target);
  }
});
