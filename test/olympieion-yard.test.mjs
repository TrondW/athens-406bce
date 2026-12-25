// The yard round the unfinished temple of Zeus: paths one can walk, stones that stand clear.
import test from 'node:test';
import assert from 'node:assert/strict';
import {yardRows} from '../src/data/olympieion-yard.js';
import {findYard} from '../tools/olympieion-yard.mjs';
import {away,inYard,yardPaths,yardSites} from '../src/world/olympieion-yard-plan.js';
import {plantingClearance} from '../src/world/house-clearance.js';
import {reservedBy} from '../src/data/reserved-ground.js';
import {yardBeasts,yardPosts} from '../src/living/yard-folk.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';

const {enu:[X,Z],W,L}=MONUMENTS_406BCE.olympieion_unfinished,onTemple=(x,z)=>Math.abs(x-X)<L/2+1&&Math.abs(z-Z)<W/2+1;
test('the table is what the tool finds today',()=>assert.deepEqual(yardRows,findYard(),'Run node tools/olympieion-yard.mjs'));
test('stones and olives stand clear of paths, houses, streets and the platform',()=>{
  const free=plantingClearance();
  for(const o of yardSites()){
    assert.ok(free(o.x,o.z,o.room*.6,false,true),`${o.kind} ${o.x},${o.z}`);
    assert.ok(away(o.x,o.z)>1&&!onTemple(o.x,o.z),`${o.kind} ${o.x},${o.z}`);
  }
  assert.ok(new Set(yardSites().map(o=>o.kind)).size===6);
});
test('no path runs over the platform, and nothing is planted on one',()=>{
  for(const [,pts] of yardPaths)for(let i=1;i<pts.length;i++)for(let t=0;t<=1;t+=.1){
    const x=pts[i-1][0]+t*(pts[i][0]-pts[i-1][0]),z=pts[i-1][1]+t*(pts[i][1]-pts[i-1][1]);
    assert.ok(!onTemple(x,z),`${x},${z}`);assert.ok(inYard(x,z)&&reservedBy(x,z,'plants'));
  }
});
test('people and goats have room to stand',()=>{
  for(const {people} of yardPosts())for(const p of people)assert.ok(!yardSites().some(o=>o.kind!=='olive'&&Math.hypot(o.x-p.x,o.z-p.z)<o.room*.62+.2),`${p.x},${p.z}`);
  for(const [,x,z] of yardBeasts())assert.ok(!onTemple(x,z));
});
