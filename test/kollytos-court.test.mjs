import test from 'node:test';
import assert from 'node:assert/strict';
import {cityLayout} from '../pipeline/residential-paths.mjs';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {courtId,courtPoint,courtRoute,courtBlocks,courtFloor,quern,dressCourt} from '../src/city/kollytos-court.js';
import {Group,Raycaster,Vector3} from 'three';
import {evidence,needs,optional,record} from './support/evidence.mjs';

const carry=evidence('kollytos-carry-20261218.json'),survey=evidence('rear-court-8190-20261218.json');
// The carrying tool loads the door register, which takes this module from the evidence.
const binding=evidence('service-atlas-binding.mjs');
const {sweep,bag}=await optional('tools/grain-carry.mjs',binding);
await cityLayout(false);
const {lots,houseColliders,landings}=prepareNeighborhoodPlan();
const p=lots.find(l=>l.id===courtId).house;
const y=p.y+p.scaleY*courtFloor;
const point=(u,v)=>courtPoint(p,u,v);

test('only the private Kollytos plot opens and only to its rear approach',()=>{
  const homes=lots.filter(l=>l.arch===3);
  const open=homes.filter(l=>houseColliders[lots.indexOf(l)].collisionParts);
  assert.deepEqual(open.map(l=>l.id),[courtId]);
  const [lot]=open,door=landings.find(p=>!p.front&&Math.hypot(p.plotX-lot.house.x,p.plotZ-lot.house.z)<.01),full=houseColliders[lots.indexOf(lot)];
  assert.equal(lot.role,'home');
  assert.equal(lot.access?.public,false);
  assert.ok(door);
  assert.deepEqual(full.collisionParts,courtBlocks(lot.house));
  const world=new AthensCollisionWorld();
  world.populateNeighborhoodHouses([full]);
  const hit=(u,v,h=y,r=.42)=>world.resolveCapsule(...point(u,v),h,r,1.72).hitCount;
  for(const [u,v] of [[0,-7.15],[-3.52,-5.4],[-3.2,8.55],[8.1,0],[-8.1,0],[-3.307,.55],quern])assert.ok(hit(u,v));
  assert.ok(hit(-3.52,-8.5,y+3));
  for(const [i,[u,v]] of courtRoute.entries()){
    const [a,b]=courtRoute[i+1]??[-3.52,-9.62];
    for(let j=0;j<=120;j++)assert.equal(hit(u+(a-u)*j/120,v+(b-v)*j/120,y,.54),0);
  }
  for(const side of [-1,1]){
    assert.equal(hit(-3.52+side*.041/p.scaleX,-8.30,y,.54),0);
    assert.ok(hit(-3.52+side*.044/p.scaleX,-8.30,y,.54));
  }
});

test('even a diagonal between the extreme edges of the two doors is screened',()=>{
  const [left,inner,outer,right]=courtBlocks({...p,x:0,z:0,rotY:0});
  const required=((inner.cx+inner.halfW)-(outer.cx-outer.halfW))/
    ((inner.cz-inner.halfD)-(outer.cz+outer.halfD));
  const possible=((right.cx-right.halfW)-(left.cx+left.halfW))/(left.halfD*2);
  assert.ok(possible>0&&required>possible);
});

test('the tread is continuous through the two bends and food tools rest under the shade',()=>{
  const root=new Group();
  dressCourt(root,p);
  root.updateMatrixWorld(true);
  const [floor,tools]=root.children;
  assert.ok(floor.userData.walkable);
  assert.ok(!tools.userData.walkable);
  for(const [u,v] of [...courtRoute.slice(0,-1),quern,[-3.52,-8.48],[-3.307,.55],[4.5,5.21]]){
    const [x,z]=point(u,v);
    const top=new Raycaster(new Vector3(x,y+2,z),new Vector3(0,-1,0)).intersectObject(floor)[0];
    assert.ok(Math.abs(top.point.y-y)<1e-5);
    assert.ok(top.face.normal.y>.99);
  }
  tools.geometry.computeBoundingBox();
  assert.ok(Math.abs(tools.geometry.boundingBox.min.y)<.001);
  assert.equal(tools.position.y,y);
});

test('a turn checks the bag between frames even when both endpoints are clear',needs(binding),()=>{
  const world=new AthensCollisionWorld();
  world.addOBB({cx:-bag.offset,cz:0,halfW:.045,halfD:.045,rotY:0,minY:0,maxY:1.55,tag:'test-post'});
  const start={x:0,z:0,y:0,yaw:0};
  assert.equal(sweep(world,0,0,0,0,start).hit,undefined);
  assert.equal(sweep(world,0,0,0,Math.PI,{...start,yaw:Math.PI}).hit,undefined);
  assert.equal(sweep(world,0,0,0,Math.PI,start).hit,'test-post');
});

test('the 3.2 L return is continuous from the quern past both sills with traffic',needs(binding,carry,survey),()=>{
  // The house still stands exactly where it was surveyed and walked.
  const {house}=record(survey);
  for(const k of ['x','y','z','rotY','scaleX','scaleY','scaleZ'])assert.ok(Math.abs(p[k]-house[k])<1e-6,k);
  const {route,environment,trials}=record(carry);
  assert.equal(route.home,courtId);
  assert.equal(route.seller,'lot--5582-475');
  assert.equal(environment.carts,6);
  assert.equal(environment.people,false);
  assert.deepEqual(route.bag,bag);
  assert.ok(route.fill<bag.height&&Math.abs(Math.PI*bag.innerRadius**2*route.fill*1000-bag.litres)<.002);
  assert.deepEqual(trials.map(t=>t.hz),[30,60,90]);
  for(const t of trials){
    assert.equal(t.clean,true);
    assert.ok(t.turn>0&&t.ticks-t.turn>=t.loadFrames&&t.loadFrames/t.hz>420);
    assert.equal(t.spawn+t.air+t.hitFrames,0);
    assert.ok(t.samples>=t.loadFrames&&t.finish<=.04&&t.moved>1120);
    assert.ok(t.interiorError<.008&&t.interiorFrames>20*t.hz);
    assert.ok(t.transfer.bagGap>.16&&t.transfer.bodyGap>.24);
    assert.deepEqual(t.contacts,{});
  }
  for(const loaded of [0,1])for(const [a,b] of courtRoute.slice(1)){
    assert.ok(trials[1].trace.some(([u,v,,k])=>k===loaded&&Math.hypot(u-a,v-b)<.26));
  }
});
