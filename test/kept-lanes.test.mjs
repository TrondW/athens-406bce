// The lanes that outlived the scattered houses still have to be walkable
// among the planned quarters, the moved wall and the restored sanctuaries.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {residentialPaths} from '../src/city/residential-paths.js';
import {stillWalked} from '../src/city/residential-reserves.js';
import {eastBankWalk} from '../src/city/east-bank-walk.js';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';

test('every lane still in use clears the wall, houses, sanctuaries and street furniture both ways',async t=>{
  t.mock.method(globalThis,'fetch',async url=>new Response(readFileSync(new URL('..'+url,import.meta.url))));
  await loadAthensTerrain();
  const layout=prepareNeighborhoodPlan(),world=new AthensCollisionWorld();
  world.populateFortificationWalls();
  world.populateMonumentsAndProps({animals:false});
  world.populateStreetObstacles();
  world.populateNeighborhoodHouses(layout.houseColliders);
  world.populateNeighborhoodHouses(layout.siteBases);
  const lanes=eastBankWalk(residentialPaths).filter(stillWalked),blocked=new Map();
  assert.ok(lanes.length>80,'lanes '+lanes.length);
  for(const [i,{pts}] of lanes.entries())for(let j=1;j<pts.length;j++)for(const [[x,z],[u,v]] of [[pts[j-1],pts[j]],[pts[j],pts[j-1]]]){
    const n=Math.max(1,Math.ceil(Math.hypot(x-u,z-v)/.14)),velocity={x:(u-x)/n,z:(v-z)/n};
    for(let k=0;k<=n;k++){
      const a=x+velocity.x*k,b=z+velocity.z*k,r=world.resolveCapsule(a,b,heightAt(a,b),.38,1.72,velocity);
      // The foot of a house on a slope is solid as well. To graze it by a finger's breadth holds nobody up.
      if(r.hitCount&&Math.hypot(r.x-a,r.z-b)>.04&&!blocked.has(i))blocked.set(i,r.hitTag+' at '+[a.toFixed(1),b.toFixed(1)]+' by '+Math.hypot(r.x-a,r.z-b).toFixed(2));
    }
  }
  assert.deepEqual([...blocked.values()],[]);
});
