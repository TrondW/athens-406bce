import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {offlineMonument} from '../pipeline/monument-models.mjs';

test('the optional Olympieion construction scene stacks its drums on horizontal beds',async t=>{
  t.mock.method(globalThis,'fetch',async path=>new Response(readFileSync(new URL('..'+path,import.meta.url))));
  const previous=globalThis.location;
  let site;
  try{
    globalThis.location={search:'?fantasy=1'};
    const {loadAthensTerrain}=await import('../src/world/athens_heightfield.js');
    const {buildUnfinishedOlympieion}=await import('../src/world/athens_monuments.js');
    await loadAthensTerrain();
    site=offlineMonument(buildUnfinishedOlympieion);
  }finally{
    if(previous===undefined)delete globalThis.location;
    else globalThis.location=previous;
  }
  const drums=site.getObjectByName('olympieion:colossal-fluted-drums');
  const p=drums.geometry.attributes.position;
  const levels=new Set();
  for(let i=0;i<p.count;i++){
    // The six-drum stack at the corner is clear of the staging yard.
    if(Math.hypot(p.getX(i)+16.5,p.getZ(i)-46)<1.21)levels.add(Math.round(p.getY(i)*100));
  }
  const intended=Array.from({length:6},(_,i)=>[292+i*166,460+i*166]).flat();
  assert.deepEqual(levels,new Set(intended));
});
