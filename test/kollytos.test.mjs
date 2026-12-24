import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {Box3} from 'three';
import {buildAthensNeighborhoods} from '../src/city/athens_neighborhoods.js';
import {loadAthensTerrain} from '../src/world/athens_heightfield.js';
import {ANCIENT_ROADS,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';

test('the entire Kollytos lane clears the oriented walls, bases and stairs by 40 cm',async()=>{
  const {fetch}=globalThis;
  try{
    globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));
    await loadAthensTerrain();
  }finally{globalThis.fetch=fetch}
  const {archetypes,placements,terraces,stairTiers}=buildAthensNeighborhoods({layoutOnly:true});
  const {width,pts}=ANCIENT_ROADS.find(r=>r.id==='south_kollytos_street');
  const near=p=>distToPolylineWithTangent(p.x,p.z,pts).dist<20;
  let checked=0;
  function check(p,bounds){
    const {min,max}=bounds,c=Math.cos(p.rotY),s=Math.sin(p.rotY);
    const corners=[];
    for(const i of [min.x,max.x])for(const j of [min.z,max.z]){
      const a=i*p.scaleX,b=j*p.scaleZ;
      corners.push([p.x+c*a+s*b,p.z-s*a+c*b]);
    }
    for(let i=1;i<pts.length;i++){
      const [x,z]=pts[i-1],[u,v]=pts[i];
      const length=Math.hypot(u-x,v-z),tx=(u-x)/length,tz=(v-z)/length;
      const road=[];
      for(const [a,b] of [pts[i-1],pts[i]])for(const d of [-width/2,width/2])
        road.push([a-tz*d,b+tx*d]);
      // A corner-only distance test misses segments crossing deep stairs.
      const free=[[tx,tz],[-tz,tx],[c,-s],[s,c]].some(([a,b])=>{
        const projection=([x,z])=>x*a+z*b;
        const t=road.map(projection),r=corners.map(projection);
        return Math.max(Math.min(...t)-Math.max(...r),Math.min(...r)-Math.max(...t))>.40;
      });
      assert.ok(free,'street clearance at '+p.x+', '+p.z);
    }
    checked++;
  }
  for(const [index,list] of placements.entries()){
    const {socle,wall}=archetypes[index];
    socle.computeBoundingBox();
    const bounds=new Box3().union(wall.boundingBox).union(socle.boundingBox);
    for(const p of list.filter(near))check(p,bounds);
  }
  for(const tier of [terraces,...stairTiers]){
    const g=tier.geometry();
    g.computeBoundingBox();
    for(const p of tier.placements.filter(near))check(p,g.boundingBox);
  }
  // The planned lots along the lane are checked in city-plan.test.mjs.
  assert.ok(checked>=15);
});
