import {test} from 'node:test';
import assert from 'node:assert/strict';
import {copyistStand,marketArrival} from '../src/living/market-arrival.js';
import {followVisitor} from '../src/living/attention.js';

function listener(baseYaw=0){
  return {baseYaw,yaw:baseYaw,speaking:false,attentive:false,lookYaw:0,lookPitch:0,attention:0};
}
const error = x => Math.abs(Math.atan2(Math.sin(x),Math.cos(x)));

test('Damon greets the arrival without shifting either foot',()=>{
  for(const hz of [24,30,60,120]){
    const r=listener(copyistStand.yaw);
    const [x,z]=marketArrival(), dx=x-copyistStand.x,dz=z-copyistStand.z;
    for(let i=0;i<hz;i++)followVisitor(r,1/hz,dx,.09,dz,false);
    assert.equal(r.yaw,r.baseYaw);
    assert.ok(error(r.yaw+r.lookYaw-Math.atan2(dx,dz))<.001);
    assert.ok(r.lookPitch<0);
  }
});

test('the head leads a large turn, follows across the angle boundary and releases after dialogue',()=>{
  for(const hz of [24,30,60,120])for(const side of [-1,1]){
    const r=listener(side*2.8), target=r.yaw+side*2.1;
    r.speaking=true;
    for(let i=0;i<hz*2;i++){
      const prev=r.yaw;
      followVisitor(r,1/hz,Math.sin(target),-.7,Math.cos(target),false);
      if(i===0)assert.ok(Math.abs(r.lookYaw)>Math.abs(r.yaw-prev));
      assert.ok(Math.abs(r.lookYaw)<=.57&&Math.abs(r.lookPitch)<=.22);
      assert.ok(Math.abs(r.yaw-prev)<=2.55/hz+1e-8);
    }
    assert.ok(error(r.yaw+r.lookYaw-target)<.001);
    r.speaking=false;
    for(let i=0;i<hz*4;i++)followVisitor(r,1/hz,23,0,11,false);
    assert.ok(error(r.yaw-r.baseYaw)<.001&&Math.abs(r.lookYaw)<.001&&r.attention<.001);
  }
});

test('Myrto notices a visitor at her side by the cart before the dialogue opens',()=>{
  const r=listener(.72);
  for(let i=0;i<90;i++)followVisitor(r,1/60,-1.33,.2,.84,false);
  assert.equal(r.attentive,true);
  assert.ok(error(r.yaw+r.lookYaw-Math.atan2(-1.33,.84))<.008);
});

test('passing behind a listener leaves them facing their work',()=>{
  const r=listener();
  for(let i=-60;i<60;i++)followVisitor(r,1/60,i/30,.05,-.8,false);
  assert.equal(r.yaw,0);
  assert.equal(r.lookYaw,0);
  assert.equal(r.attentive,false);
});
