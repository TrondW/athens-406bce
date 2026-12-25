// A builder that rests in between gets what it asked for only when it has finished.
import test from 'node:test';import assert from 'node:assert/strict';import {readFileSync} from 'node:fs';
import {building,delivered,patient,whole} from '../src/core/in-steps.js';
import {slowly} from '../src/core/shader-store.js';

const rest=()=>new Promise(done=>setTimeout(done,0)),run=steps=>building(()=>slowly(steps,-1,rest),rest);
const loader=()=>patient({load(url,ok,progress,fail){setTimeout(()=>url==='gone'?fail(Error('no such file')):ok(url),0)}});

test('a model that comes during the build is set up from the finished list, and before the next build',async()=>{
  const seen=[],l=loader();
  function* trees(){
    const list=[1,2,3,4];l.load('scan',()=>seen.push('scan '+list.length));delivered(Promise.resolve('grown')).then(v=>seen.push(v+' '+list.length));
    for(let i=0;i<6;i++)yield;
    list.length=2;for(let i=0;i<6;i++)yield;
    return list;
  }
  function* houses(){seen.push('houses');yield}
  assert.deepEqual(await run(trees()),[1,2]);await run(houses());
  assert.deepEqual(seen.slice().sort(),['grown 2','houses','scan 2']);assert.equal(seen[2],'houses');
});
test('without a build everything comes at once, and what fails still says so',async()=>{
  const seen=[];await new Promise(done=>loader().load('a',v=>{seen.push(v);done()}));assert.deepEqual(seen,['a']);
  assert.equal(await delivered(Promise.resolve(5)),5);await assert.rejects(delivered(Promise.reject(Error('x'))),/x/);
  await new Promise(done=>loader().load('gone',null,null,e=>{seen.push(e.message);done()}));
  let late;function* b(){loader().load('b',()=>{throw Error('broken model')},null,e=>late=e.message);for(let i=0;i<5;i++)yield}
  await run(b());await rest();assert.equal(late,'broken model');
});
test('a build that breaks lets go of what waits for it, and one may run inside another',async()=>{
  let got=0;function* bad(){delivered(Promise.resolve()).then(()=>got++);yield;yield;throw Error('broken')}
  await assert.rejects(run(bad()),/broken/);await rest();assert.equal(got,1);
  const order=[];function* one(){yield;yield}
  await building(async()=>{delivered(Promise.resolve()).then(()=>order.push('model'));await run(one());order.push('still at work');await rest()},rest);await rest();
  assert.deepEqual(order,['still at work','model']);assert.equal(whole(function*(){yield;return 3}),3);
});
test('no builder of the page takes its models from an impatient loader',()=>{
  for(const f of ['world/athens_flora','world/athens_sculptures','world/athens_acropolis_detail','world/port-animals','city/athens_living_props','living/living_traffic']){
    const s=readFileSync(new URL('../src/'+f+'.js',import.meta.url),'utf8');assert.equal((s.match(/new GLTFLoader\(\)/g)??[]).length,(s.match(/patient\(new GLTFLoader\(\)\)/g)??[]).length,f);
  }
  assert.match(readFileSync(new URL('../src/athens_main.js',import.meta.url),'utf8'),/const inTurn=steps=>film\?whole\(\(\)=>steps\):building\(/);
});
