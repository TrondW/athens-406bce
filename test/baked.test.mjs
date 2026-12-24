// The baked city must be the calculated one, number for number.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {calculate,inputsOf,root,sumNow} from '../tools/bake-city.mjs';
import {checksum,write} from '../src/core/baked.js';
const file=JSON.parse(fs.readFileSync(root+'/src/data/baked/city.json'));
const bin=fs.readFileSync(root+'/src/data/baked/city.bin'),words=new Uint32Array(bin.buffer.slice(bin.byteOffset,bin.byteOffset+bin.length));

test('the baked city belongs to the sources as they are now',()=>{
  assert.deepEqual(file.inputs,inputsOf(),'Run node tools/bake-city.mjs');
  assert.equal(file.sum,sumNow(file.inputs),'Run node tools/bake-city.mjs');
  assert.equal(file.binSum,checksum(words));
});
test('plan and levelled ground are the calculated ones',async()=>{
  const now=await calculate(),{cityPlan,revivePlan}=await import('../src/city/city-plan.js'),{gradeCity}=await import('../src/world/city-grading.js');
  assert.ok(write(file.plan)===now.plan,'plan');
  assert.deepEqual([...words],[...now.words]);assert.equal(file.ground.start,now.start);assert.deepEqual(file.ground.pads,now.pads);
  // Through the way the page takes. Apart from the heights noted meanwhile, nothing is missing.
  const bare=p=>({...p,lots:p.lots.map(({level,...l})=>l),sites:p.sites.map(({level,pad,...l})=>l)});
  assert.deepEqual(bare(revivePlan(file.plan)),bare(cityPlan()));
  const levels=cityPlan().lots.map(l=>l.level),N=Math.sqrt(now.before.length),half=JSON.parse(fs.readFileSync(root+'/external_assets/terrain/athens_terrain_meta.json')).core.halfExtentM;
  gradeCity(now.before,N,half,{...file.ground,words});
  assert.ok(Buffer.from(now.before.buffer).equals(Buffer.from(now.after.buffer)),'ground');
  assert.deepEqual(cityPlan().lots.map(l=>l.level),levels);
});
test('a changed letter or number changes the checksum',()=>{
  assert.notEqual(checksum('street 5.1'),checksum('street 5.2'));
  assert.notEqual(checksum(Uint32Array.of(1,2,3)),checksum(Uint32Array.of(1,3,2)));
  assert.equal(write([-0,0,1.1]),'[-0,0,1.1]');assert.ok(Object.is(JSON.parse(write([-0]))[0],-0));
});
test('an old, broken or missing bake is never used: the page calculates',async()=>{
  globalThis.document={};globalThis.location={search:''};const said=[],info=console.info;console.info=t=>said.push(t);
  let alter=(at,text)=>text;
  globalThis.fetch=async at=>{const b=fs.readFileSync(root+at),t=alter(at,b);return t===null?{ok:false,status:404}:{ok:true,json:async()=>JSON.parse(t),text:async()=>String(t),arrayBuffer:async()=>new Uint8Array(t).buffer}};
  try{
    const {baked}=await import('../src/core/baked.js?page');
    assert.ok(await baked('city'));assert.equal(said.length,0);
    alter=(at,t)=>at===file.inputs[0]?t+' ':t;assert.equal(await baked('city'),null);
    alter=(at,t)=>at===file.inputs.at(-1)?null:t;assert.equal(await baked('city'),null);
    alter=(at,t)=>{if(!at.endsWith('.bin'))return t;const c=Buffer.from(t);c[9]^=1;return c};assert.equal(await baked('city'),null);
    alter=(at,t)=>at.endsWith('city.json')?null:t;assert.equal(await baked('city'),null);
    assert.equal(said.length,4);
  }finally{console.info=info;delete globalThis.document;delete globalThis.location}
});
