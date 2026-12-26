import {readFileSync} from 'node:fs';
import {StreetWalkerController} from '../../../src/core/walker_controller.js';
import {PerspectiveCamera,Vector3,Texture,TextureLoader} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {offlineMonument} from '../../../pipeline/monument-models.mjs';
import {prepareWorld} from '../../../tools/city-geometry.mjs';
import {heightAt} from '../../../src/world/athens_heightfield.js';
import {atticaGround} from '../../../src/world/attica-ground.js';
import {terrainSurface} from '../../../src/world/ground-dressing.js';
import {buildAtticaFlora} from '../../../src/world/athens_flora.js';
import {buildAtticaCoreGeometry} from '../../../src/world/athens_terrain_mesh.js';
import {buildAthensRoadsAndWaterworks} from '../../../src/city/athens_roads.js';
import {buildAthensLivingProps} from '../../../src/city/athens_living_props.js';
import {buildAthensLivingTraffic} from '../../../src/living/living_traffic.js';
import {buildAthensCrowds} from '../../../src/living/crowds.js';
import {buildAthensNeighborhoods} from '../../../src/city/athens_neighborhoods.js';
import {phaleronApproach,buildPhaleronApproach} from '../../../src/city/phaleron-approach.js';
import {sacredWayExtension,buildSacredWayExtension} from '../../../src/city/survey-fortifications.js';
// Offline steering check. Mesh lighting, input and the moving view require Chrome.
import assert from 'node:assert/strict';
const {world}=await prepareWorld();
const originalFetch=globalThis.fetch;
globalThis.fetch=async path=>{
  if(typeof path!=='string'||!/^\/src\/data\/[a-zA-Z0-9_-]+\.bin$/.test(path))throw Error('Unexpected asset '+path);
  return new Response(readFileSync('.'+path));
};
TextureLoader.prototype.load=()=>new Texture();
GLTFLoader.prototype.load=()=>{};
const soil=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
const flora=offlineMonument(()=>buildAtticaFlora(soil));
world.populateTreeTrunks(flora.userData.treeColliders);
const population={people:false,animals:false};
const roads=offlineMonument(buildAthensRoadsAndWaterworks);
roads.add(buildPhaleronApproach(soil,roads.getObjectByName('road-itonian_road')));
roads.add(buildSacredWayExtension(soil,roads.getObjectByName('road-sacred_way')));
const livingProps=offlineMonument(()=>buildAthensLivingProps(roads,population));
const neighborhoods=offlineMonument(()=>buildAthensNeighborhoods().group);
for(const group of [roads,livingProps,neighborhoods])group.updateMatrixWorld(true);
const {group,walkableHeightAt:floor}=buildAthensCrowds(null,{roads,livingProps,neighborhoods},population);
world.populateStreetObstacles(group.userData.streetObstacleColliders);
const birds=new Uint8Array(readFileSync('src/data/rock-dove.bin')).buffer;
const carts=offlineMonument(()=>buildAthensLivingTraffic({},floor,birds));
world.addDynamicProvider(carts.getDynamicColliders);
let time=0;
class Walker extends StreetWalkerController{ _bindEvents(){} }
const engine={camera:new PerspectiveCamera(),floatingOrigin:{worldToLocalXZ:(x,z)=>[x,z]},setViewMode(){}};
for(const path of [phaleronApproach,sacredWayExtension])for(const dir of [1,-1]){
 const route=path.pts.slice();
 if(path===phaleronApproach)route.unshift([136.01,655],[144.15,684.56],[151.16,710]);
 if(dir===-1)route.reverse();
 const visitor=new Walker(engine,{target:new Vector3()},{collisionWorld:world,getWalkableY:floor,showAvatar:false});
 visitor.enterAt(...route[0],Math.atan2(route[0][0]-route[1][0],route[0][1]-route[1][1]));
 visitor.keys.add('w');
 let frames=0,hits=0,missed=0,air=0,step=0;
 for(const target of route.slice(1)){
  const distance=()=>Math.hypot(visitor.worldPos.x-target[0],visitor.worldPos.z-target[1]);
  let remaining=100+Math.ceil(distance()*25);
  while(distance()>.12){
   if(remaining--<=0){missed++;console.log('stopped',visitor.worldPos,target,visitor.lastCollision);break}
   const {x,z}=visitor.worldPos,y=visitor._feetY;
   visitor.yaw=Math.atan2(x-target[0],z-target[1]);
   carts.update(time+=1/60,1/60);
   visitor.update(1/60);
   frames++;
   if(!visitor._isGrounded)air++;
   if(visitor.lastCollision.hitCount)hits++;
   step=Math.max(step,Math.abs(visitor._feetY-y));
  }
  if(missed)break;
 }
 console.log(JSON.stringify({route:path.id,dir,frames,hits,missed,air,step,x:visitor.worldPos.x,z:visitor.worldPos.z}));
 assert.equal(missed,0);
 assert.equal(hits,0);
 assert.equal(air,0);
 assert.ok(step<.15);
}
globalThis.fetch=originalFetch;

