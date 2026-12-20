// Offline cross-check of the camera book against live production geometry.
// No WebGL context. A clean probe does not certify the rendered sightline.
import {readFileSync} from 'node:fs';
import {MeshBasicMaterial} from 'three/webgpu';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {HERO_ENTERABLE_BUILDINGS,buildEnterableShell} from '../src/streaming/interior_streamer.js';
import {readReeds} from '../src/living/reeds.js';
import {buildFestival} from '../src/living/festival.js';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {kidPlacements} from '../src/living/market.js';
import {roomCamera} from './city-scenes.mjs';

const read=path=>readFileSync(new URL('..'+path,import.meta.url));
const round=n=>Math.round(n*1000)/1000;
export async function prepareWorld({animals=false}={}){
  const fetch=globalThis.fetch;
  try{
    globalThis.fetch=async path=>{
      if(!/^\/external_assets\/terrain\/[a-zA-Z0-9_.-]+$/.test(path))throw Error('Unexpected terrain resource');
      return new Response(read(path));
    };
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  const world=new AthensCollisionWorld();
  const mats=new Proxy({},{get:(o,name)=>o[name]??=new MeshBasicMaterial({name})});
  const entries=HERO_ENTERABLE_BUILDINGS.map(spec=>{
    const {floorY,stairPlan}=buildEnterableShell(spec,mats,{geometryOnly:true});
    return {...spec,spec,floorY,stairPlan,depth:spec.d,landingDepth:stairPlan.landingDepth,doorOpenT:1};
  });
  const {houseColliders,siteBases}=buildAthensNeighborhoods({layoutOnly:true});
  const houses=houseColliders.concat(siteBases);
  world.populateNeighborhoodHouses(houses,entries);
  world.populateEnterableBuildings(entries);
  world.populateMonumentsAndProps({animals});
  world.populateFortificationWalls();
  const festival=buildFestival(heightAt,world,readReeds(read('/src/data/market_reeds.bin')),null,{animals});
  await festival.ready;
  // The browser adds these after loading the kid mesh. The offline
  // geometry pass has no Image or texture loader.
  if(animals)for(const [cx,cz,,size] of kidPlacements){
    const y=heightAt(cx,cz);
    world.addCylinder({cx,cz,radius:.396*size,minY:y-.05,maxY:y+.77*size,tag:'market'});
  }
  return {world,entries,houses};
}

// Survey cameras can be elevated. Test their full view axis for terrain,
// without treating intended aerial shots as player starts.
export function sightline(v,ground=heightAt){
  const [x,z]=v.posXZ,[u,w]=v.targetXZ;
  const y=ground(x,z)+v.dy,h=ground(u,w)+v.tdy;
  const count=Math.max(2,Math.ceil(Math.hypot(u-x,w-z)/.25));
  let min=Infinity,nearest=0;
  for(let i=0;i<=count;i++){
    const t=i/count;
    const d=y+t*(h-y)-ground(x+t*(u-x),z+t*(w-z));
    if(d<min){min=d;nearest=t}
  }
  if(!Number.isFinite(min))throw Error('Invalid terrain profile '+v.id);
  return {id:v.id,samples:count+1,clearance:round(min),fraction:round(nearest)};
}

export function inspectLocation(scene,{world,entries}){
  const issues=[],checks=[];
  const entry=entries.find(e=>e.id===scene.id);
  function probe(x,z,y){
    if(![x,z,y].every(Number.isFinite))throw Error('Invalid camera in '+scene.id);
    const result=world.resolveCapsule(x,z,y);
    const push=Math.hypot(x-result.x,z-result.z);
    return {push:round(push),obstacle:result.hitTag||null};
  }
  for(const v of scene.views){
    if(v.posXZ){
      const check=sightline(v);
      if(check.clearance<0)issues.push(v.id+' crosses terrain by '+(-check.clearance)+' m');
      checks.push(check);
    }else{
      const [x,z]=v.room?roomCamera(entry,v.id):v.walk;
      const y=entry?.floorY??heightAt(x,z);
      const hit=probe(x,z,y);
      checks.push({id:v.id,x,z,feet:round(y),...hit});
      if(hit.push>.01)issues.push(v.id+' shifts '+hit.push+' m at '+hit.obstacle);
    }
  }
  if(entry){
    const [a,b]=roomCamera(entry,'threshold'),[x,z]=roomCamera(entry,'inside');
    const n=Math.ceil(Math.hypot(x-a,z-b)/.08);
    let worst={push:0};
    for(let i=0;i<=n;i++){
      const hit=probe(a+(x-a)*i/n,b+(z-b)*i/n,entry.floorY);
      if(hit.push>worst.push)worst=hit;
    }
    checks.push({id:'open-door',samples:n+1,...worst});
    if(worst.push>.01)issues.push('Threshold route contacts '+worst.obstacle);
  }
  return {checks,issues};
}
