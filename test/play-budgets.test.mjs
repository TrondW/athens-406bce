import test from 'node:test';
import assert from 'node:assert/strict';
import {createDetailBudget,createMotionBudget} from '../src/core/quality.js';
import {createPlaceModels} from '../src/city/place-models.js';

test('the drawing size settles where a place is slow at full size and quick when smaller',()=>{
  const b=createMotionBudget();let changes=[],last=0;
  for(let i=0;i<6000;i++){
    const level=b.step([.042,.020,.016][b.level],0);
    if(level!==last)changes.push(i);last=level;
  }
  assert.ok(changes.length<22,`${changes.length} changes in 6000 frames`);
  assert.ok(changes.filter(i=>i>3000).length<=4);
  b.rest();assert.equal(b.level,0);
  const lone=createMotionBudget();
  for(let i=0;i<300;i++)lone.step(i%40?.017:.09,0);
  assert.equal(lone.level,0,'a lone hitch changes nothing');
});
test('small detail draws in only under lasting load, and has a floor',()=>{
  const d=createDetailBudget();
  for(let i=0;i<600;i++)d.update(1/60,0);
  assert.equal(d.scale,1);
  for(let i=0;i<2000;i++)d.update(.05,1);
  assert.equal(d.scale,.55);
  for(let i=0;i<300;i++)d.update(1/60,0);
  assert.equal(d.scale,.55,'no quick return');
  for(let i=0;i<6000;i++)d.update(1/60,0);
  assert.equal(d.scale,1);
});
test('street models come nearest first, and a failure falls back to the page',async()=>{
  const asked=[],worker={postMessage(kind){asked.push(kind);queueMicrotask(()=>worker.onmessage({data:kind.includes('bad')?{kind,error:'x'}:
    {kind,attributes:{position:{array:new Float32Array(9),size:3,normalized:false}},index:null}}))},terminate(){}};
  const m=createPlaceModels(async()=>worker);
  assert.equal(m.ask('bench'),false,'cheap models stay on the page');
  assert.ok(m.ask('flower/rose/1',50));assert.ok(m.ask('trade/bad/0',9));
  await new Promise(r=>setTimeout(r,5));
  assert.deepEqual(asked,['trade/bad/0','flower/rose/1']);
  assert.equal(m.take('trade/bad/0'),false);
  assert.equal(m.take('flower/rose/1').attributes.position.count,3);
  const none=createPlaceModels(async()=>{throw new Error('no worker')});
  none.ask('flower/rose/1');await new Promise(r=>setTimeout(r,5));
  assert.ok(none.failed);assert.equal(none.ask('flower/rose/1'),false);
});
