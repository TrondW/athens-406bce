// What is drawn stops him, and what is open lets him in (tools/place-solids.mjs, src/core/drawn-solid.js).
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BoxGeometry} from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {drawnSolids,drawnFloors} from '../src/core/drawn-solid.js';
import {placeSolids,placeTreads} from '../src/data/place-solids.js';
import {floorKinds,floorRoom,pieceFloors,placeBases,publicPlaces,siteThings,solidKinds} from '../src/city/public-places.js';
import {placeShape} from '../src/city/place-shapes.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';

const box=(w,h,d,x,y,z)=>new BoxGeometry(w,h,d).translate(x,y,z);
test('a stall is its board and its posts, not a block',()=>{
  const posts=[-1,1].flatMap(i=>[-1,1].map(j=>box(.08,2.2,.08,i*1.5,1.1,j*1.2))),parts=drawnSolids(mergeGeometries([box(2,.9,.5,0,.45,.6),box(3.2,.05,2.6,0,2.2,0),...posts]));
  assert.equal(parts.length,5,JSON.stringify(parts));const [board]=parts;assert.ok(Math.abs(board[2]-1)<.09&&Math.abs(board[3]-.25)<.09&&Math.abs(board[5]-.9)<.09,JSON.stringify(board));
});
test('a gap he cannot enter is closed, one he can enter stays open',()=>{
  const two=gap=>drawnSolids(mergeGeometries([box(1,1,1,-.5-gap/2,.5,0),box(1,1,1,.5+gap/2,.5,0)])),covers=(p,u,v)=>p.some(b=>Math.abs(u-b[0])<b[2]&&Math.abs(v-b[1])<b[3]);
  assert.ok(covers(two(.4),0,0));assert.ok(!covers(two(1.1),0,0));
});
test('what hangs above him is a part of its own; what he steps over is none',()=>{
  const p=drawnSolids(mergeGeometries([box(2,.1,.1,0,1.6,0),box(1,.15,1,0,.075,3)]));assert.ok(p.length&&p.every(b=>b[4]>1.4),JSON.stringify(p));
});
test('the table has every kind there is, and is made from the models as they are',()=>{
  const kinds=solidKinds();assert.deepEqual(Object.keys(placeSolids),kinds);
  for(const kind of kinds.filter((k,i)=>i%19===3))assert.equal(JSON.stringify(drawnSolids(placeShape(kind),{most:40,floors:placeTreads[kind]})),JSON.stringify(placeSolids[kind]),kind+': run node tools/place-solids.mjs');
});
test('a floor on steps carries, and no longer bars; a bench and the base of a statue do not carry',()=>{
  const steps=mergeGeometries([box(5,.2,4,0,.1,0),box(4.4,.2,3.4,0,.3,0),box(.4,1,.4,1,.9,0)]),floors=drawnFloors(steps),at=(u,v)=>Math.max(0,...floors.filter(b=>Math.abs(u-b[0])<=b[2]&&Math.abs(v-b[1])<=b[3]).map(b=>b[4]));
  assert.equal(at(-1,0),.4);assert.equal(at(2.35,0),.2);assert.equal(at(3,0),0);
  const solids=drawnSolids(steps,{floors});assert.ok(solids.length>0&&solids.every(b=>Math.abs(b[0]-1)<.2&&b[2]<.35),JSON.stringify(solids));
  assert.deepEqual(drawnFloors(box(2.4,.46,.5,0,.23,0)),[]);assert.deepEqual(drawnFloors(box(6,.57,3,0,.285,0)),[]);
});
test('every raised floor of a small building carries at the height it is drawn',()=>{
  const kinds=floorKinds();assert.deepEqual(Object.keys(placeTreads),kinds.filter(k=>placeTreads[k]));
  for(const kind of kinds.filter((k,i)=>placeTreads[k]&&i%7===2))assert.equal(JSON.stringify(drawnFloors(placeShape(kind),{room:floorRoom(kind)})),JSON.stringify(placeTreads[kind]),kind+': run node tools/place-solids.mjs');
  const floor=pieceFloors((x,z)=>.01*x),o=siteThings().find(o=>o.trade==='krene'),y=(u,v)=>{const c=Math.cos(o.yaw),s=Math.sin(o.yaw);return floor(o.x+c*u+s*v,o.z-s*u+c*v)};
  assert.ok(Math.abs(y(0,1)-.01*o.x-.29)<.02);assert.ok(Math.abs(y(0,2)-.01*o.x-.09)<.02);assert.equal(y(0,2.4),null);
});
test('he can stand under the awning of a stall in the lanes, and the things by the doors stop him',()=>{
  const world=new AthensCollisionWorld();world.populateNeighborhoodHouses(placeBases(()=>0));const {stalls,doors}=publicPlaces();let in_=0,held=0;
  const free=(o,u,v)=>{const c=Math.cos(o.yaw),s=Math.sin(o.yaw);return !world.resolveCapsule(o.x+c*u+s*v,o.z-s*u+c*v,0,.3,1.5).hitCount};
  for(const o of stalls)for(let u=-.6;u<=.6;u+=.2)if(free(o,u,-.75)||free(o,u,-.9)){in_++;break}
  for(const o of doors)if(!free(o,0,0))held++;
  assert.ok(in_>stalls.length*.6,in_+' of '+stalls.length+' stalls let him in at the back');assert.equal(held,doors.length);
});
test('a speaker in court stands on his stone and not in it',()=>{
  // Two stones before the benches, thirty centimetres high; whoever stands on one is carried by it and held up by nothing.
  const stones=placeTreads['trade/jury/0'].filter(r=>Math.abs(Math.abs(r[0])-1.9)<.1&&Math.abs(r[1]-1.6)<.1&&r[4]>.25);assert.equal(stones.length,2);
  for(const u of [-1.9,1.9])assert.ok(!placeSolids['trade/jury/0'].some(r=>Math.abs(u-r[0])<r[2]&&Math.abs(1.6-r[1])<r[3]&&r[4]<1.7),'a wall where the speaker stands');
});
