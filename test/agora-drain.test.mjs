import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Raycaster} from 'three';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {drainCrossings} from '../src/world/agora-drain.js';
import {buildCouncilHall,buildAgoraTholos,buildRoyalStoa,buildZeusStoa,
  buildTwelveGodsAltar} from '../src/world/athens_monuments.js';
import {MONUMENTS_406BCE as sites} from '../src/data/monuments_406bce.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';

let water,bridges,walk;
const monuments=[];
const world=new AthensCollisionWorld();
before(async()=>{
  const fetch=globalThis.fetch;
  try{
    globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  offlineMonument(()=>{
    const roads=buildAthensRoadsAndWaterworks();
    water=roads.getObjectByName('agora-great-drain');
    bridges=roads.getObjectByName('agora-great-drain-footbridges');
    walk=buildAthensCrowds(null,{roads},{people:false}).walkableHeightAt;
    monuments.push(buildCouncilHall(sites.old_bouleuterion_metroon),buildAgoraTholos(),
      buildZeusStoa(),buildRoyalStoa(),buildTwelveGodsAltar());
  });
  for(const g of monuments)g.updateMatrixWorld(true);
  world.populateMonumentsAndProps();
});

const down=new Raycaster(new Vector3(),new Vector3(0,-1,0));
const up=new Raycaster(new Vector3(),new Vector3(0,1,0));
test('the exposed Great Drain descends past the archives and clears every terrace',()=>{
  const p=water.geometry.attributes.position;
  assert.ok(p.count>=130);
  for(let i=0;i<p.count;i+=2){
    const y=p.getY(i);
    assert.equal(p.getY(i+1),y);
    if(i)assert.ok(y<p.getY(i-2));
    for(const t of [-.37,0,.5,1,1.37]){
      const x=p.getX(i)*(1-t)+p.getX(i+1)*t;
      const z=p.getZ(i)*(1-t)+p.getZ(i+1)*t;
      assert.ok(y>atticaGround(x,z)+.1);
      assert.equal(world.resolveCapsule(x,z,y).hitCount,0);
      down.ray.origin.set(x,y+18,z);
      const top=down.intersectObjects(monuments,true)[0]?.point.y;
      assert.ok(top===undefined||top<heightAt(x,z),'occupied bank at '+[x,z]);
      if(t===.5&&(i===0||i===p.count-2)){
        up.ray.origin.set(x,y,z);
        const throat=up.intersectObject(bridges)[0];
        assert.ok(throat&&throat.distance>.21);
      }
    }
  }
});

test('both drain bridges stand above water and carry the walker up and down each stair',()=>{
  assert.equal(drainCrossings.length,2);
  for(const {point} of drainCrossings)for(const v of [-1.35,-.7,0,.7,1.35]){
    let last;
    for(let j=-92;j<=92;j++){
      const u=j*.05,[x,z]=point(u,v),feet=walk(x,z);
      assert.equal(world.resolveCapsule(x,z,feet).hitCount,0);
      if(last!==undefined)assert.ok(Math.abs(last-feet)<.20,'high rise at '+[x,z]);
      last=feet;
      if(Math.abs(u)>3.97)continue;
      down.ray.origin.set(x,feet+2,z);
      const landing=down.intersectObject(bridges)[0];
      assert.ok(landing&&Math.abs(feet-landing.point.y)<.022,'foot contact at '+[x,z]);
      if(Math.abs(u)>.87)continue;
      const surface=down.intersectObject(water)[0];
      up.ray.origin.copy(surface.point);
      assert.ok(up.intersectObject(bridges)[0].distance>.40);
    }
  }
});
