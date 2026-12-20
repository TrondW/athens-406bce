import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {clearAreopagusRoofs} from '../src/world/athens_flora.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {queryRoadReserve} from '../src/city/athens_master_plan.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';

test('the two transplanted trees clear the Areopagus roofs without shifting adjacent trees',async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  const ground=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  const {houseColliders,stairTiers}=buildAthensNeighborhoods({layoutOnly:true});
  const cypress={x:-183.64566,z:-175.73318,yaw:.58};
  const olive={x:-158.10167,z:-187.14089,yaw:2.3};
  const adjacent={x:-164.204,z:-184.02};
  const trees=[cypress,adjacent],fruit=[olive];
  clearAreopagusRoofs(trees,fruit,ground);
  assert.deepEqual(trees,[cypress,{x:-164.204,z:-184.02}]);
  assert.deepEqual(fruit,[olive]);
  // Measured canopy radii of 1.41 m and 5.59 m plus a margin at the eaves.
  for(const [tree,radius,yaw] of [[cypress,1.41,.58],[olive,5.59,2.3]]){
    const {x,y,z}=tree;
    assert.equal(tree.yaw,yaw);
    assert.ok(ground(x,z)-y>.2&&ground(x,z)-y<.4);
    assert.ok(queryRoadReserve(x,z).clearance>radius);
    for(const {cx,cz,rotY,halfW,halfD} of houseColliders){
      const u=(x-cx)*Math.cos(rotY)-(z-cz)*Math.sin(rotY);
      const v=(z-cz)*Math.cos(rotY)+(x-cx)*Math.sin(rotY);
      const clearance=Math.hypot(Math.max(0,Math.abs(u)-halfW),Math.max(0,Math.abs(v)-halfD));
      assert.ok(clearance>radius+1,'tree at '+x+', '+z+' reaches a house');
    }
    for(const tier of stairTiers)for(const stair of tier.placements)
      assert.ok(Math.hypot(stair.x-x,stair.z-z)>4);
  }
});
