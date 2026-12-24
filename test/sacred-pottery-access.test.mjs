import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {heightAt,loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {marketObstacles} from '../src/city/market-pitches.js';
import {sacredPottery} from '../src/city/sacred-way.js';

test('Sacred Way stock blocks a walker even with the crowd switched off',async()=>{
  const fetch=globalThis.fetch;
  try{
    globalThis.fetch=async path=>new Response(await readFile(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  const {group}=buildAthensCrowds(null,{},{people:false,animals:false});
  const world=new AthensCollisionWorld();
  world.populateStreetObstacles(group.userData.streetObstacleColliders);
  const walk=(x,z)=>world.resolveCapsule(x,z,heightAt(x,z),.42,1.72);
  const stock=marketObstacles([sacredPottery.stall]);
  assert.equal(stock.length,8);
  for(const {x,z} of stock)assert.equal(walk(x,z).hitTag,'prop:market-stall');
  // The observed approaches reach the display from the road and its side.
  for(const [x,z,u,v] of [
    [-737.82244,-737.62005,-735.62260,-742.63912],
    [-738.87572,-738.08170,-736.77623,-742.87179],
  ]){
    for(let i=0;i<=60;i++)assert.equal(walk(x+(u-x)*i/60,z+(v-z)*i/60).hitTag,null);
  }
});
