import test from 'node:test';
import assert from 'node:assert/strict';
import {Vector3} from 'three';
import {pottersWheel} from '../src/streaming/workshop-craft.js';
import {wheel} from '../src/streaming/workshop-layout.js';

test('throwing lines wrap smoothly and the compressed lip varies by hand',()=>{
  const {vase}=pottersWheel(),{position,normal}=vase.attributes;
  const stride=vase.parameters.points.length,offset=vase.parameters.segments*stride;
  const v=(data,i)=>new Vector3().fromBufferAttribute(data,i);
  for(let i=0;i<stride;i++){
    assert.ok(v(position,i).distanceTo(v(position,i+offset))<.00001);
    assert.ok(v(normal,i).distanceTo(v(normal,i+offset))<.00001);
  }
  const heights=[];
  for(let j=0;j<offset;j+=stride){
    let h=0;
    for(let i=0;i<stride;i++)h=Math.max(h,position.getY(j+i)-wheel.top);
    heights.push(h);
  }
  const variation=Math.max(...heights)-Math.min(...heights);
  assert.ok(variation>.002 && variation<.006);
});

test('slip streaks and broken curls contact the wood without crossing the working edge',()=>{
  const {curls}=pottersWheel();
  for(const chip of curls){
    const p=chip.attributes.position;
    let minY=Infinity,maxY=0;
    for(let i=0;i<p.count;i++){
      const r=Math.hypot(p.getX(i)-wheel.x,p.getZ(i)-wheel.z);
      assert.ok(r<wheel.radius-.075);
      minY=Math.min(minY,p.getY(i));
      maxY=Math.max(maxY,p.getY(i));
    }
    assert.ok(Math.abs(minY-wheel.top)<.0003);
    assert.ok(maxY>wheel.top+.001 && maxY<wheel.top+.02);
  }
});
