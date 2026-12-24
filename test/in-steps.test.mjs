import test from 'node:test';
import assert from 'node:assert/strict';
import {inSteps,whole} from '../src/core/in-steps.js';
test('steps keep their order, and a frame ends when its time is used up',async()=>{
  let now=0,frames=0;const seen=[],step=(n,ms)=>{now+=ms;seen.push([frames,n])};
  const works=[function*(){step('a',4);yield;step('b',4);yield;step('c',4);return 7},()=>step('d',1)];
  await inSteps(works,{ms:6,next:async()=>{frames++},clock:()=>now});
  assert.deepEqual(seen.map(s=>s[1]),['a','b','c','d']);assert.equal(seen[0][0],seen[1][0]);assert.ok(seen[2][0]>seen[1][0]);
  assert.equal(whole(works[0]),7);assert.equal(whole(()=>5),5);
});
