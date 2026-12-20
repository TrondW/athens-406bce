// Exercise the routes actually available in the saved atlas. Motion setup
// follows the gate replay, including the controller's normal acceleration.
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {Texture,TextureLoader,PerspectiveCamera,Vector3} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {prepareWorld} from './city-geometry.mjs';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {buildAtticaFlora,waitForFloraModels} from '../src/world/athens_flora.js';
import {heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {servicePath} from './household-routes.mjs';
import {buildAthensNeighborhoods,prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {buildAthensLivingProps} from '../src/city/athens_living_props.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {buildAthensLivingTraffic} from '../src/living/living_traffic.js';
import {StreetWalkerController} from '../src/core/walker_controller.js';
import {followGateRoute} from './west-gates-route.js';
import {loadDoorwayHerm} from '../src/streaming/doorway-herm.js';
import {pedestrianLine} from './pedestrian-line.mjs';

class Walker extends StreetWalkerController {
  _bindEvents(){} // No DOM keyboard. The route holds W and changes yaw.
}
const read=url=>readFileSync(new URL('..'+url,import.meta.url));
// Preload the same carving as the browser before mounting the street props.
// Node fetch has no document base for the root-relative asset URL.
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
const roadside=process.argv.includes('--roadside');
const careful=process.argv.includes('--stroll-turns');
const {world}=await prepareWorld({animals});
const roads=offlineMonument(()=>buildAthensRoadsAndWaterworks());
const population={people:false,animals};
const livingProps=offlineMonument(()=>buildAthensLivingProps(roads,population));
// Include the same terrace faces and threshold stairs as a walker sees.
const {group:neighborhoods}=offlineMonument(()=>buildAthensNeighborhoods());
const {group,walkableHeightAt}=buildAthensCrowds(null,{roads,livingProps,neighborhoods},population);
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
const signature=path=>createHash('sha256').update(read(path)).digest('hex');
print({utc:new Date().toISOString(),routeHash:signature('/src/city/residential-paths.js'),atlasHash:signature('/docs/Reconstruction.html'),doorHash:signature('/src/city/access-doors.js'),...population,neighborhoods:neighborhoods.name,trunks:flora.userData.treeColliders.length,carts:traffic?.cartCount??0,playerBraking:animals,roadside,careful,radius:walker.playerRadius});

if(process.argv.includes('--grain-carry')){
  const {walkCarry}=await import('./grain-carry.mjs');
  const life=JSON.parse(read('/docs/Reconstruction.html').toString().split('id="data">')[1].split('</script>')[0]).scene.life;
  walkCarry({walker,traffic,world,print,signature,read,layout:prepareNeighborhoodPlan(),life});
}else if(process.argv.includes('--peripatos-supply')){
  const {walkSupply}=await import('./peripatos-supply.mjs');
  await walkSupply({walker,traffic,world,walkableHeightAt,print,signature,layout:prepareNeighborhoodPlan()});
}else if(process.argv.includes('--grain-doors')){
  const {walkDoors}=await import('./grain-doors.mjs');
  const life=JSON.parse(read('/docs/Reconstruction.html').toString().split('id="data">')[1].split('</script>')[0]).scene.life;
  walkDoors({walker,traffic,print,signature,read,layout:prepareNeighborhoodPlan(),life});
}else if(process.argv.includes('--alternatives')){
  const {scenario}=await import('./service-alternatives.mjs');
  const life=JSON.parse(read('/docs/Reconstruction.html').toString().split('id="data">')[1].split('</script>')[0]).scene.life;
  const layout=prepareNeighborhoodPlan();
  for(let k=0;k<7;k++){
    const {result,store,after}=scenario(layout.lots,layout,life,k);
    print({removed:result.removed,group:k,digest:result.digest});
    const ids=result.cases.map(c=>c.id);
    walkServices({k,ids,life});
    walkServices({k,ids,life,store,after});
  }
}else if(process.argv.includes('--crank')){
  const {walkStation}=await import('./crank-station.mjs');
  walkStation({walker,traffic,read,signature,print,walkableHeightAt});
}else if(process.argv.includes('--delivery')){
  const {walkDelivery}=await import('./grain-delivery.mjs');
  await walkDelivery({walker,traffic,walkableHeightAt,read,signature,print,world});
}else if(process.argv.includes('--water-carry')){
  const {walkWater}=await import('./water-journey.mjs');
  walkWater({walker,traffic,read,signature,print});
}else if(process.argv.includes('--aprons')){
  const {walkAprons}=await import('./service-aprons.mjs');
  walkAprons({walker,traffic,print,signature,stairs:neighborhoods.userData.stairBases});
}else if(process.argv.includes('--lane-probes')){
  const {probeLanes}=await import('./service-lanes.mjs');
  probeLanes({walker,traffic,walkableHeightAt,read,signature,print});
}else walkServices();

function walkServices(trial){
  const {parcels,network}=trial?.life??JSON.parse(read('/docs/Reconstruction.html').toString().split('id="data">')[1].split('</script>')[0]).scene.life;
  const grainOnly=process.argv.includes('--grain-customers');
  const tripods=['lot-2800-432','lot-2436-634','lot-2452-339','lot-2515-494',
    'lot-2702-291','lot-2723-617','lot-2385-829'];
  const samples=process.argv.includes('--facing')?
    ['lot-296--6945','lot--303-5271','lot-222--7064','lot--313-5452']:
    process.argv.includes('--tripods')?tripods:
    grainOnly?JSON.parse(read('/docs/coordination/evidence/grain-customers.json')).map(c=>c.id):[
    'lot--8027--4949', // compact court with washing basin
    'lot-2568--5653',  // larger court with private draw
    'lot--4967--3578', // pottery worker
    'lot--6294--7630', // baker
    'lot--4906--6334', // side lane
    'lot--4942-5740',  // remote household with a commode
    'lot-4708--2268',  // Kydathenaion customer previously directed to the back
  ];
  const classes=['water','worship','grain','bread or produce','work','bread','produce'];
  let tick=0,finished=0,stops=0,roundTrips=0,meters=0;
  for(const id of trial?.ids??samples){
    const i=parcels.findIndex(t=>t[0]===id);
    if(i<0)throw Error('Changed sample parcel '+id);
    const visits=parcels[i][14].concat(network.goods.map(list=>list[i]));
    for(const k of (trial?[trial.k]:grainOnly?[2]:[0,1,2,5,6,4])){
      const service=classes[k];
      const [j,length]=trial?.after?.[i]??visits[k],pts=servicePath(trial?.store??network,i,k);
      const match={id,role:parcels[i][2],service,to:parcels[j]?.[0],provider:parcels[j]?.[2],length};
      if(trial)match.alternative=!!trial.after;
      if(j<0){print({...match,status:'no route'});continue}
      if(!pts.length||pts.length===1&&length!==0)throw Error('Missing service route for '+id);
      if(pts.length===1){print({...match,status:'same landing'});continue}
      const actual=pts.slice(1).reduce((a,[x,z],m)=>a+Math.hypot(x-pts[m][0],z-pts[m][1]),0);
      if(Math.abs(actual-length)>.501)throw Error('Network distance mismatch for '+id);
      const line=roadside?pedestrianLine(pts):pts;
      const {advance,record,targets}=followGateRoute(walker,line,.17);
      const maxTicks=60*(2*actual/(careful?walker.strollSpeed:walker.walkSpeed)+30);
      const drops=[];
      let paused=0,drop;
      for(let frame=0;frame<maxTicks;frame++){
        if(careful){
          // Ordinary Alt input over the last metre of each leg. A fast
          // reversal can carry the player past a narrow stopping point.
          const [x,z]=targets[0];
          if(Math.hypot(walker.worldPos.x-x,walker.worldPos.z-z)<1)walker.keys.add('alt');
          else walker.keys.delete('alt');
        }
        const distance=record.moved;
        walker.update(1/60);
        traffic?.update(++tick/60,1/60,walker.worldPos,walker.active);
        if(!walker._isGrounded){
          const {x,z}=walker.worldPos;
          if(!drop){
            drop={x,z,frames:0,maxGap:0};
            drops.push(drop);
          }
          drop.frames++;
          drop.maxGap=Math.max(drop.maxGap,walker._feetY-walkableHeightAt(x,z));
        }else drop=null;
        if(advance())break;
        // A long straight leg without a waypoint is still forward progress.
        paused=record.moved-distance<.0002?paused+1:0;
        if(paused>480)break;
      }
      roundTrips++;
      if(targets.length){
        const {x,z}=walker.worldPos;
        record.obstruction={x,z,goal:targets[0]};stops++;
      }else finished++;
      meters+=record.moved;
      const {obstruction,finish,moved,contacts,spawn,air,step}=record;
      print({...match,finish,moved,contacts,spawn,air,step,drops,ticks:record.ticks,obstruction});
    }
  }
  print({roundTrips,finished,stops,meters});
  if(stops)process.exitCode=1;
}
