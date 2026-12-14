import assert from 'node:assert/strict';
import {test} from 'node:test';
import {AthensInteriorStreamer} from '../src/streaming/interior_streamer.js';

function street(capacity) {
  const entries=[48,32,0,64,20,72,56,15].map(x=>({spec:{id:'door-'+x,x,z:0}}));
  const s=Object.create(AthensInteriorStreamer.prototype);
  s.cache=new Map();
  s._ensureCached=(entry,mount)=>{
    const key=entry.spec.id;
    if(!s.cache.has(key))s.cache.set(key,{mount});
    return s.cache.get(key);
  };
  Object.assign(s,{entries,maxCached:capacity,activeDist:16,_prewarmStarted:false});
  return s;
}

test('a street arrival prepares every fitting room once and attaches only the nearby rooms',()=>{
  const s=street(8);
  assert.equal(s.prepareStreetArrival({x:0,z:0}),8);
  assert.deepEqual([...s.cache.values()].map(o=>o.mount),[true,true,false,false,false,false,false,false]);
  assert.ok([...s.cache.values()].every(o=>o.prewarmed));
  assert.equal(s.prepareStreetArrival({x:0,z:0}),0);
  s.startIdlePrewarm();
  assert.equal(s._prewarmStarted,false);
  assert.equal(s._prewarmTimer,undefined);
});
test('a small cache prepares only the closest arrivals',()=>{
  const s=street(3);
  assert.equal(s.prepareStreetArrival({x:0,z:0}),2);
  assert.deepEqual([...s.cache.keys()],['door-0','door-15']);
});
