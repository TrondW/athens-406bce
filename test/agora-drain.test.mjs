import {before,test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Vector3,Raycaster,Mesh,MeshBasicMaterial,DoubleSide} from 'three';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {cutTerrain} from '../src/world/terrain-holes.js';
import {terrainTiles} from '../src/world/terrain-tiles.js';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {openDrain,coveredDrain,drainHoles,drainWidth} from '../src/world/agora-drain.js';
import {buildCouncilHall,buildAgoraTholos,buildRoyalStoa,buildZeusStoa,
  buildTwelveGodsAltar} from '../src/world/athens_monuments.js';
import {MONUMENTS_406BCE as sites} from '../src/data/monuments_406bce.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';

let water,stone,covers,walk;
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
    stone=roads.getObjectByName('agora-great-drain-stone');
    covers=roads.getObjectByName('agora-great-drain-covers');
    walk=buildAthensCrowds(null,{roads},{people:false}).walkableHeightAt;
    monuments.push(buildCouncilHall(sites.old_bouleuterion_metroon),buildAgoraTholos(),
      buildZeusStoa(),buildRoyalStoa(),buildTwelveGodsAltar());
  });
  for(const g of monuments)g.updateMatrixWorld(true);
  world.populateMonumentsAndProps();
});

const down=new Raycaster(new Vector3(),new Vector3(0,-1,0));
const drop=(x,z,o)=>{down.ray.origin.set(x,heightAt(x,z)+18,z);return down.intersectObjects([o].flat(),true)[0]};
const middles=pts=>pts.slice(1).flatMap((p,i)=>[.1,.3,.5,.7,.9].map(t=>pts[i].map((v,k)=>v+(p[k]-v)*t)));

test('the mouth narrows from 2.75 m to 1 m over thirty metres, as excavated',()=>{
  assert.ok(Math.abs(openDrain.length-30)<.6);
  assert.equal(drainWidth(0),2.75);
  assert.equal(drainWidth(openDrain.length),1);
  // It lies between the yard of the Tholos and the square.
  for(const [x] of openDrain.pts)assert.ok(x>-391&&x<-386);
});

test('the water falls northward inside the channel, below the square',()=>{
  const p=water.geometry.attributes.position;
  for(let i=0;i<p.count;i+=2){
    assert.equal(p.getY(i+1),p.getY(i));
    if(i)assert.ok(p.getY(i)<p.getY(i-2));
    const x=(p.getX(i)+p.getX(i+1))/2,z=(p.getZ(i)+p.getZ(i+1))/2;
    assert.ok(p.getY(i)<atticaGround(x,z)-.05);
    if(i&&i<p.count-2){
      const f=.43,mix=read=>(read(i)+read(i+1))/2*(1-f)+(read(i+2)+read(i+3))/2*f;
      const [u,y,v]=['getX','getY','getZ'].map(k=>mix(n=>p[k](n))),bed=drop(u+.21,v,stone);
      assert.ok(y-bed.point.y>.005&&y-bed.point.y<.08,'dry or deep at '+[u,v,y-bed.point.y]);
    }
  }
});

test('the drawn soil is opened over the channel and nowhere else',()=>{
  const geo=buildAtticaCoreGeometry(),surface=atticaGround;
  const triangles=geo.index.count;
  cutTerrain(geo,drainHoles());
  assert.equal(geo.index.count%6,0);
  const mesh=new Mesh(geo,new MeshBasicMaterial({side:DoubleSide}));
  for(const [x,z] of middles(openDrain.pts))assert.equal(drop(x,z,mesh),undefined);
  for(const [x,z] of middles(openDrain.pts))for(const side of [-2.4,2.4,-6,6]){
    const hit=drop(x+side,z,mesh);
    assert.ok(Math.abs(hit.point.y-surface(x+side,z))<.002,'soil moved at '+[x+side,z]);
  }
  assert.ok(geo.index.count-triangles<4000);
  // The four by four tiles still divide it.
  assert.equal(terrainTiles(mesh,512).length,16);
});

test('cover slabs lie flush with the square and carry the walker across',()=>{
  for(const [x,z] of middles(coveredDrain)){
    const top=drop(x,z,covers);
    if(top)assert.ok(Math.abs(top.point.y-atticaGround(x,z))<.035,'slab stands out at '+[x,z]);
    if(z>-398)continue;
    for(let u=-2;u<=2;u+=.25)
      assert.equal(world.resolveCapsule(x+u,z,walk(x+u,z)).hitTag,null,'blocked at '+[x+u,z]);
  }
  // The open channel stops him.
  for(const [x,z] of middles(openDrain.pts).slice(4))assert.equal(world.resolveCapsule(x,z,heightAt(x,z)).hitTag,'agora:great-drain');
});

test('no building stands on the line',()=>{
  for(const [x,z] of [...middles(openDrain.pts),...middles(coveredDrain)])assert.equal(drop(x,z,monuments),undefined);
});
