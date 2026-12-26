import {wallMoved} from './support/old-plan.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {StreetWalkerController} from '../src/core/walker_controller.js';
import {PerspectiveCamera,Vector3,Texture,TextureLoader} from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {offlineMonument} from '../pipeline/monument-models.mjs';
import {cityLayout,streets} from '../pipeline/residential-paths.mjs';
import {westernFeeder} from '../pipeline/clearance-links.mjs';
import {heightAt} from '../src/world/athens_heightfield.js';
import {atticaGround} from '../src/world/attica-ground.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {buildAtticaFlora} from '../src/world/athens_flora.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {buildAthensRoadsAndWaterworks} from '../src/city/athens_roads.js';
import {buildAthensLivingProps} from '../src/city/athens_living_props.js';
import {buildAthensLivingTraffic} from '../src/living/living_traffic.js';
import {buildAthensCrowds} from '../src/living/crowds.js';
import {buildAthensNeighborhoods,prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {residentialPaths,routedLandings,routedCenters,directPoints} from '../src/city/residential-paths.js';
import {roadWidthAt} from '../src/city/athens_master_plan.js';

// Trace numbers describe dated reviews. Insertions are sorted by landing
// and can shift every later trace. Match both the door and its parcel.
const controls=[
  [4147,8381,[-315.26,326.108]],[4610,9231,[307.051,425.181]],
  [3005,6002,[-711.517,-45.052]],[1072,2055,[212.921,-536.823]],
  [2977,5851,[-876.749,-69.367]],[4245,8502,[181.834,318.333]],
  // The northern bench has a continuous retaining wall at these four
  // former endpoints. All now join a shared lane below the masonry.
  [2419,4743,[-4.701,-209.764]],[2564,5041,[19.03,-171.129]],
  [2620,5148,[-52.83,-169.01]],[2669,5243,[-88.539,-159.586]],
];
const turningThresholds=[controls[1],[2864,5616,[-805.943,-113.447]]];
function resolveControl([original,door,center],landings){
  const i=routedLandings.indexOf(door);
  const label='original trace '+original+', landing '+door;
  assert.ok(i>=0,'Missing '+label);
  assert.deepEqual(routedCenters[i],center,label+' in export');
  const {plotX,plotZ}=landings[door];
  assert.deepEqual([plotX,plotZ].map(v=>Math.round(v*1000)/1000),center,label+' in plan');
  return i;
}
const next=new Map(residentialPaths.flatMap(({pts})=>pts.slice(1).map((p,i)=>[pts[i].join(),p])));
const ground=(x,z)=>atticaGround(x,z,heightAt);
const dist=([x,z],[u,v])=>Math.hypot(x-u,z-v);
function extend(i,landings){
  const {x,z}=landings[routedLandings[i]];
  const route=[[x,z],residentialPaths[i].pts[0]];
  const visited=new Set();
  while(next.has(route.at(-1).join())){
    const k=route.at(-1).join();
    assert.ok(!visited.has(k));visited.add(k);
    route.push(next.get(k));
  }
  const [a,b]=route.at(-1);
  let target,length=Infinity;
  for(const r of streets)for(let j=1;j<r.pts.length;j++){
    const [u,v]=r.pts[j-1],[p,q]=r.pts[j],dx=p-u,dz=q-v;
    const t=Math.max(0,Math.min(1,((a-u)*dx+(b-v)*dz)/(dx*dx+dz*dz||1)));
    const point=[u+t*dx,v+t*dz],d=dist(point,[a,b]);
    if(d<=roadWidthAt(r,a,b)/2+1e-6&&d<length){
      length=d;target={point,road:r.id,along:[dx/Math.hypot(dx,dz),dz/Math.hypot(dx,dz)]};
    }
  }
  assert.ok(target);
  if(length>1e-6)route.push(target.point);
  const [dx,dz]=target.along;
  route.push([target.point[0]+dx,target.point[1]+dz]);
  return {route,road:target.road};
}

function* walk(pts,step=.12){
  if(pts.length===1)yield [...pts[0],0,1];
  for(let i=1;i<pts.length;i++){
    const [x,z]=pts[i-1],[u,v]=pts[i],d=dist(pts[i],pts[i-1]),n=Math.ceil(d/step);
    if(!n)continue;
    for(let j=0;j<=n;j++)yield [x+(u-x)*j/n,z+(v-z)*j/n,(u-x)/d,(v-z)/d];
  }
}

test('reviewed doors and western passage reach a street with trunk, street and traffic collisions enabled',wallMoved,async t=>{
  t.mock.method(TextureLoader.prototype,'load',()=>new Texture());
  t.mock.method(GLTFLoader.prototype,'load',()=>{});
  const {landings}=await cityLayout();
  t.mock.method(globalThis,'fetch',async path=>new Response(readFileSync(new URL('..'+path,import.meta.url))));
  const core=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  const flora=offlineMonument(()=>buildAtticaFlora(core));
  const trees=flora.userData.treeColliders;
  assert.ok(trees.length>5000);
  const trunks=new AthensCollisionWorld();
  trunks.populateTreeTrunks(trees);
  let probes=0;
  for(const {pts} of [...residentialPaths,...directPoints.map(p=>({pts:[p]}))]){
    for(const [x,z] of walk(pts)){
      const hit=trunks.resolveCapsule(x,z,ground(x,z),.42,1.72);
      if(hit.hitCount)assert.fail('Tree contact at '+[x,z]);
      probes++;
    }
  }
  t.diagnostic(trees.length+' trunks checked at '+probes+' samples');
  const population={people:false,animals:false};
  const roads=offlineMonument(buildAthensRoadsAndWaterworks);
  const livingProps=offlineMonument(()=>buildAthensLivingProps(roads,population));
  const neighborhoods=offlineMonument(()=>buildAthensNeighborhoods().group);
  for(const group of [roads,livingProps,neighborhoods])group.updateMatrixWorld(true);
  const {group,walkableHeightAt:floor}=buildAthensCrowds(null,{roads,livingProps,neighborhoods},population);
  const world=new AthensCollisionWorld();
  world.populateNeighborhoodHouses(neighborhoods.userData.houseColliders);
  world.populateNeighborhoodHouses(neighborhoods.userData.siteBases);
  world.populateFortificationWalls();
  world.populateMonumentsAndProps(population);
  world.populateStreetObstacles(group.userData.streetObstacleColliders);
  world.populateTreeTrunks(trees);
  const turn=[224.477,342.175];
  let deflections=0,maxOffset=0;
  const streetContacts=new Map();
  for(const {pts} of [...residentialPaths,...directPoints.map(p=>({pts:[p]}))]){
    for(const [x,z] of walk(pts)){
      const r=world.resolveCapsule(x,z,ground(x,z),.42,1.72);
      if(!r.hitCount)continue;
      const offset=Math.hypot(r.x-x,r.z-z);
      if(r.hitTag!=='house'){
        const key=r.hitTag+','+Math.round(x/5)+','+Math.round(z/5);
        if(!streetContacts.has(key)||streetContacts.get(key).offset<offset)streetContacts.set(key,{x,z,offset});
        continue;
      }
      if(dist(turn,[x,z])>.6||offset>.0161)
        assert.fail('Unreviewed displacement at '+[x,z,r.hitTag,offset]);
      deflections++;
      maxOffset=Math.max(maxOffset,offset);
    }
  }
  t.diagnostic(JSON.stringify({deflections,maxOffset}));
  assert.deepEqual([...streetContacts.entries()],[],'Street furniture or retaining edge on a residential approach');
  const data=Uint8Array.from(readFileSync(new URL('../src/data/rock-dove.bin',import.meta.url))).buffer;
  const carts=offlineMonument(()=>buildAthensLivingTraffic({},floor,data));
  world.addDynamicProvider(()=>carts.getDynamicColliders());
  const reviewed=controls.map(control=>resolveControl(control,landings));
  const feeder=routedLandings.indexOf(5851),bend=routedLandings.indexOf(8502);
  assert.ok(residentialPaths[feeder].pts.some(q=>dist(q,westernFeeder[2])<1e-6));
  let time=0;
  const issues=[];
  for(const i of reviewed){
    const {route,road}=extend(i,landings);
    for(const direction of [1,-1]){
      const line=direction===1?route:[...route].reverse();
      const hits=new Map();
      let count=0,shortest=1,step=0,previous;
      for(const [x,z,dx,dz] of walk(line)){
        carts.update(time+=.075,.075);
        const h=floor(x,z);
        assert.ok(Number.isFinite(h));
        if(previous!=null)step=Math.max(step,Math.abs(h-previous));
        previous=h;
        const arm=world.raycastCameraArm(x,h+1.68,z,x-dx*3.2,h+2.2,z-dz*3.2);
        assert.ok(arm>=.14&&arm<=1);
        shortest=Math.min(shortest,arm);
        for(const radius of [.38,.42]){
          const hit=world.resolveCapsule(x,z,h,radius,1.72,{x:dx,z:dz});
          if(hit.hitTag==='house'&&radius===.42&&dist(turn,[x,z])<.6){
            assert.ok(Math.hypot(hit.x-x,hit.z-z)<=.0161);
            continue;
          }
          if(hit.hitCount&&!hits.has(hit.hitTag+radius))hits.set(hit.hitTag+radius,{x,z,radius,tag:hit.hitTag});
        }
        count++;
      }
      t.diagnostic(JSON.stringify({i,landing:routedLandings[i],road,direction,count,shortest,step,hits:[...hits.values()]}));
      issues.push(...hits.values());
    }
  }
  class Walker extends StreetWalkerController{ _bindEvents(){} }
  const engine={camera:new PerspectiveCamera(),floatingOrigin:{worldToLocalXZ:(x,z)=>[x,z]},setViewMode(){}};
  // Crossing a landing is a separate check from reaching a street. A worn
  // stone lip used to expose the ground below for as little as 12 mm.
  // Preserve all original cart timings by adding the flights at the end.
  const {stairBases}=prepareNeighborhoodPlan();
  const runs=reviewed.map(i=>({i,route:extend(i,landings).route}));
  for(const control of turningThresholds){
    const [,door]=control,i=resolveControl(control,landings);
    const {x,z,rotY}=landings[door],s=Math.sin(rotY),c=Math.cos(rotY);
    const flight=stairBases.find(b=>Math.hypot(b.cx+s*b.halfD-x,b.cz+c*b.halfD-z)<1e-4);
    assert.ok(flight&&Math.abs(flight.halfD*2-3.77)<1e-4,'12-step turned flight '+door);
    const run=flight.halfD*2;
    const station=t=>[x+(t-run)*s,z+(t-run)*c];
    // Start on the upper turning pad, beyond the closed household door.
    // The uncached centre and the pedestrian sampler must both stay on stone.
    for(const support of ['wheel',undefined]){
      let prior=floor(...station(.54),support),change=0;
      for(let mm=541;mm<=Math.round(run*1000);mm++){
        const y=floor(...station(mm/1000),support);
        change=Math.max(change,Math.abs(y-prior));
        assert.ok(Math.abs(y-prior)<=.22,'Lost tread at '+[door,mm,support,prior,y]);
        prior=y;
      }
      t.diagnostic(JSON.stringify({door,support:support??'pedestrian',change}));
    }
    runs.push({i,door,route:[station(.54),[x,z],residentialPaths[i].pts[0]]});
  }
  for(const {i,door,route} of runs){
    for(const direction of [1,-1]){
      const line=direction===1?route:[...route].reverse();
      const visitor=new Walker(engine,{target:new Vector3()},{collisionWorld:world,getWalkableY:floor,showAvatar:false});
      visitor.enterAt(...line[0],Math.atan2(line[0][0]-line[1][0],line[0][1]-line[1][1]));
      visitor.keys.add('w');visitor.keys.add('alt');
      let frames=0,hits=0,missed=0,air=0;
      for(const target of line.slice(1)){
        let n=0;
        while(dist([visitor.worldPos.x,visitor.worldPos.z],target)>.06){
          if(n++>720){missed++;break}
          const {x,z}=visitor.worldPos;
          visitor.yaw=Math.atan2(x-target[0],z-target[1]);
          carts.update(time+=1/60,1/60);
          visitor.update(1/60);
          frames++;
          if(!visitor._isGrounded)air++;
          if(visitor.lastCollision.hitCount){
            if(visitor.lastCollision.hitTag!=='house'||i!==bend||dist([x,z],turn)>.7){
              if(!issues.some(row=>row.i===i&&row.direction===direction))issues.push({i,direction,x,z,contact:visitor.lastCollision.hitTag});
            }
            hits++;
          }
        }
        if(missed){issues.push({missed:target,i,direction});break}
      }
      t.diagnostic(JSON.stringify({controller:i,door,direction,frames,hits,air,missed}));
      if(air)issues.push({i,direction,air});
    }
  }
  assert.deepEqual(issues,[]);
});
