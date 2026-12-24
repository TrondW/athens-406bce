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
