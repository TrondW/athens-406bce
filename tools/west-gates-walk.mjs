// Run with node tools/west-gates-walk.mjs. Retain the player locomotion,
// including acceleration, collision resolution, terrain steps and camera.
import {readFileSync} from 'node:fs';
import {Texture,TextureLoader,PerspectiveCamera,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {prepareWorld} from './city-geometry.mjs';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildAtticaFlora,waitForFloraModels} from '../src/world/athens_flora.js';
import {heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {eridanosBed} from '../src/world/eridanos-bed.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {buildAthensLivingProps} from '../src/city/athens_living_props.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {buildAthensLivingTraffic} from '../src/living/living_traffic.js';
import {StreetWalkerController} from '../src/core/walker_controller.js';
import {followGateRoute,gateRoutes} from './west-gates-route.js';
import {loadDoorwayHerm} from '../src/streaming/doorway-herm.js';

class Walker extends StreetWalkerController {
  _bindEvents(){} // No DOM keyboard. The route holds W and changes yaw.
}
const read=url=>readFileSync(new URL('..'+url,import.meta.url));
// Node has no document base for the carving's root-relative URL. Cache
// the real mesh before mounting street props, as in service-walk.mjs.
const fetchOriginal=globalThis.fetch;
try{
  globalThis.fetch=async url=>{
    if(url!=='/src/data/doorway-herm.bin')throw Error('Unexpected herm request '+url);
    return new Response(read(url));
  };
  await loadDoorwayHerm();
}finally{globalThis.fetch=fetchOriginal}
const loader=new GLTFLoader().register(()=>({name:'textureHandles',loadTexture:async()=>new Texture()}));
TextureLoader.prototype.load=()=>new Texture();
GLTFLoader.prototype.loadAsync=async url=>{
  const bytes=read(url);
  return loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
};
GLTFLoader.prototype.load=function(url,ok,progress,fail){this.loadAsync(url).then(ok,fail)};
const animals=process.argv.includes('--carts');
const {world}=await prepareWorld({animals});
const roads=offlineMonument(()=>buildAthensRoadsAndWaterworks());
const population={people:false,animals};
const livingProps=offlineMonument(()=>buildAthensLivingProps(roads,population));
const {group,walkableHeightAt}=buildAthensCrowds(null,{roads,livingProps},population);
world.populateStreetObstacles(group.userData.streetObstacleColliders);
const core=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
const flora=offlineMonument(()=>buildAtticaFlora(core));
await waitForFloraModels();
world.populateTreeTrunks(flora.userData.treeColliders);
const traffic=animals?offlineMonument(()=>buildAthensLivingTraffic({},walkableHeightAt,new Uint8Array(read('/src/data/rock-dove.bin')).buffer)):null;
if(traffic)world.addDynamicProvider(()=>traffic.getDynamicColliders());
const engine={camera:new PerspectiveCamera(),floatingOrigin:{worldToLocalXZ:(x,z)=>[x,z]},setViewMode(){}};
const walker=new Walker(engine,{target:new Vector3()},{collisionWorld:world,getWalkableY:walkableHeightAt,showAvatar:false});
const print=obj=>console.log(JSON.stringify(obj,(k,v)=>typeof v==='number'?+v.toFixed(4):v));
print({utc:new Date().toISOString(),...population,trunks:flora.userData.treeColliders.length,carts:traffic?.cartCount??0,radius:walker.playerRadius});
let tick=0;
for(const [route,pts] of gateRoutes()){
  const {advance,record,targets}=followGateRoute(walker,pts);
  const length=pts.slice(1).reduce((d,[x,z],i)=>d+Math.hypot(x-pts[i][0],z-pts[i][1]),0);
  const maxTicks=60*(2*length/walker.walkSpeed+15);
  for(let i=0;i<maxTicks;i++){
    traffic?.update(++tick/60,1/60);
    walker.update(1/60);
    if(route==='Channel probe')record.maxImmersion=Math.max(record.maxImmersion??0,eridanosBed().stage(walker.worldPos.x)-walker._feetY);
    if(advance())break;
  }
  if(targets.length){
    const {x,z}=walker.worldPos;
    record.obstruction={x,z,goal:targets[0]};
    process.exitCode=1;
  }
  print({route,...record});
}
