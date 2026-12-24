import test from 'node:test';
import assert from 'node:assert/strict';
import {createFrameShare} from '../src/core/frame-share.js';

test('builders share one limit, and nobody waits for long',()=>{
  let t=0;const share=createFrameShare(9,()=>t),got={a:0,b:0,c:0,d:0};let worst=0;
  for(let f=0;f<400;f++){
    share.open();const from=t;
    for(const k of Object.keys(got))share.give(k,k==='d'?20:6,ms=>{assert(ms<=9);got[k]++;t+=ms+1});
    worst=Math.max(worst,t-from);share.close();
  }
  assert(worst<=20,'a frame took '+worst);
  for(const k in got)assert(got[k]>100,k+' got '+got[k]);
});
test('one that no longer asks holds nobody up, and stills have no limit',()=>{
  let t=0;const share=createFrameShare(5,()=>t),spend=()=>{t+=6;return true};
  share.open();assert(share.give('a',5,spend));assert.equal(share.give('b',5,spend),undefined);share.close();
  share.open();assert.equal(share.give('a',5,spend),undefined);share.close();
  share.open();assert(share.give('a',5,spend),'b has gone');share.close();
  for(let i=0;i<9;i++)assert(share.give('a',5,spend));
});

test('quiet work waits for time left over between pictures, but not for ever',()=>{
  let t=0;const share=createFrameShare(9,()=>t);let done=0;const ask=(ms=2)=>{share.open();const r=share.give('fronts',ms,left=>{done++;t+=left;return left},true);share.close();return r};
  assert(ask()>0,'one picture at a time: at once');
  share.spares=true;done=0;
  assert.equal(ask(),undefined);assert.equal(done,0);
  assert(share.spend(5));assert.equal(done,1);assert(!share.spend(5),'done once');
  for(let i=0;i<8;i++)assert.equal(ask(),undefined);
  assert(ask()>0,'nothing left over for eight pictures');
  assert(ask(20)>0,'after a jump it cannot wait');
  ask();assert(!share.spend(.2),'too little time');assert.equal(share.spend(3),true);
});
