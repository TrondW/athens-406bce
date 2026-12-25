// Hens scatter and a dog steps aside when he comes at them (src/living/shy.js).
import test from 'node:test';import assert from 'node:assert/strict';
import * as T from 'three';
import {createBeasts} from '../src/living/beasts.js';
import {random} from '../src/living/folk-wardrobe.js';
const wall=-1.4; // a wall along x = -1.4
function yard(list){
  let n=0;const dice=random(9),hit=(x,z,y,r)=>({x,z,hitCount:x-r<wall?1:0});
  const herds=createBeasts({species:{},group:new T.Group(),time:{value:0}},{ground:()=>0,hit,roll:()=>dice(++n%9973)}),beasts=list.map(a=>herds.add(...a)),eye={x:0,y:1.6,z:-5};
  return {beasts,eye,run(s,vz){for(let i=0;i<s*60;i++){eye.z+=vz/60;herds.update(1/60,eye)}}};
}
test('hens before his feet run off a little way, not into the wall, and peck again',()=>{
  const hens=Array.from({length:7},(_,i)=>['chicken_stand',-.9+.3*i,.2*(i%3),i,i*3.1,{hen:true}]),y=yard(hens);y.run(.5,0);const from=y.beasts.map(b=>[b.x,b.z]);
  let quick=0;for(let i=0;i<40;i++){y.run(.1,1.9);quick=Math.max(quick,...y.beasts.map(b=>b.speed));for(const b of y.beasts)assert.ok(b.x>wall,'through the wall')}
  assert.ok(quick>1.2&&quick<3.2,'they run: '+quick.toFixed(1));const gone=y.beasts.filter((b,i)=>Math.hypot(b.x-from[i][0],b.z-from[i][1])>.5).length;assert.ok(gone>=5,gone+' of 7 went');
  y.run(6,0);assert.ok(y.beasts.every(b=>b.speed<.4),'and calm down');assert.ok(y.beasts.every((b,i)=>Math.hypot(b.x-from[i][0],b.z-from[i][1])<6));
});
test('a dog in his way goes a step aside and looks at him; one lying down stays',()=>{
  const y=yard([['dog_standing',.05,0,Math.PI,4],['dog_standing',3,0,0,5,{lies:true}]]),[dog,old]=y.beasts;y.run(.3,0);y.run(4,1.9);
  assert.ok(Math.abs(dog.x-.05)>.35,'aside: '+dog.x.toFixed(2));assert.ok(Math.hypot(old.x-3,old.z)<.01);
});
test('nobody near, nobody runs',()=>{const y=yard([['dog_standing',2.6,0,0,4]]);y.run(4,1.9);assert.equal(y.beasts[0].haste,0)});
