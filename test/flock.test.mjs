import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {doveGeometry,flightFeathers,glide} from '../src/living/flock.js';
const bytes=new Uint8Array(readFileSync(new URL('../src/data/rock-dove.bin',import.meta.url)));
test('feeding keeps the toes fixed and brings the beak down to the paving',()=>{
  const geo=doveGeometry(bytes.buffer);
  const {position:p,feed,flight,color}=geo.attributes;
  assert.equal(color.count,p.count);
  assert.ok(geo.index.count/3<3000);
  let beak=0,feet=0;
  for(let i=0;i<p.count;i++){
    if(p.getZ(i)>p.getZ(beak))beak=i;
    if(p.getY(i)<.012){
      assert.equal(feed.getY(i),0);
      assert.equal(feed.getZ(i),0);
      assert.ok(flight.getY(i)>.022);
      feet++;
    }
    assert.ok(p.getY(i)+feed.getY(i)>-.001);
  }
  assert.ok(feet>5);
  const tip=p.getY(beak)+feed.getY(beak);
  assert.ok(tip>=.002&&tip<.02,'beak height '+tip);
});
test('each wing has the same reach, and a startled bird reaches its destination without overshoot',()=>{
  const wings=flightFeathers();
  wings.computeBoundingBox();
  const {min,max}=wings.boundingBox;
  assert.ok(max.x>.30 && max.x<.36);
  assert.ok(Math.abs(min.x+max.x)<.0001);
  assert.equal(glide(0),0);
  assert.equal(glide(1),1);
  for(let i=1;i<=100;i++)assert.ok(glide((i-1)/100)<glide(i/100));
});
test('a truncated or unrelated mesh is rejected',()=>{
  assert.throws(()=>doveGeometry(bytes.slice(0,-1).buffer),/Incomplete/);
  assert.throws(()=>doveGeometry(new ArrayBuffer(8)),/Invalid/);
});
