import {wallMoved} from './support/old-plan.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {cityLayout,streets} from '../pipeline/residential-paths.mjs';
import {residentialPaths,routedLandings,routedCenters} from '../src/city/residential-paths.js';
import {distToPolylineWithTangent,CIVIC_EXCLUSIONS,ANCIENT_STREAMS,isInsideHousingLimit,roadWidthAt} from '../src/city/athens_master_plan.js';
import {heightAt} from '../src/world/athens_heightfield.js';

import {atticaGround} from '../src/world/attica-ground.js';
import {openDrain} from '../src/world/agora-drain.js';

const {obstacles,landings}=await cityLayout();
const ground=(x,z)=>atticaGround(x,z,heightAt);

test('generated lanes start outside a landing and end on a street or a connected branch',wallMoved,()=>{
  assert.equal(residentialPaths.length,routedLandings.length);
  assert.equal(routedCenters.length,routedLandings.length);
  assert.ok(routedLandings.length>3500);
  const next=new Map(),rear=new Set(),primary=new Set();
  for(const [i,k] of routedLandings.entries()){
    const {plotX,plotZ,front}=landings[k];
    assert.deepEqual(routedCenters[i],[plotX,plotZ].map(v=>Math.round(v*1000)/1000),'landing '+k);
    const key=plotX+','+plotZ;
    if(front)primary.add(key);
    else {
      assert.ok(!rear.has(key));
      rear.add(key);
    }
  }
  assert.ok(rear.size>0);
  for(const key of rear)assert.ok(!primary.has(key));
  for(const [i,{pts,width}] of residentialPaths.entries()){
    const {x,z,front}=landings[routedLandings[i]];
    assert.ok(i===0||routedLandings[i]>routedLandings[i-1]);
    assert.ok(front!==undefined&&isInsideHousingLimit(x,z)&&Math.hypot(x-pts[0][0],z-pts[0][1])<=2.3);
    assert.ok(width>=1&&width<1.5&&pts.length>=2);
    for(let j=1;j<pts.length;j++){
      const key=pts[j-1].join();
      assert.ok(!next.has(key));
      assert.notEqual(key,pts[j].join());
      next.set(key,pts[j]);
    }
  }
  let joined=0;
  for(const {pts} of residentialPaths){
    let p=pts.at(-1);
    if(next.has(p.join()))joined++;
    const seen=new Set();
    while(next.has(p.join())){
      const key=p.join();
      assert.ok(!seen.has(key),'cycle at '+key);
      seen.add(key);p=next.get(key);
    }
    const [x,z]=p;
    assert.ok(streets.some(r=>distToPolylineWithTangent(x,z,r.pts).dist<=roadWidthAt(r,x,z)/2+1e-6),
      'stranded lane at '+p);
  }
  assert.ok(joined>residentialPaths.length*.5);
});

test('inferred paths respect terrain, water, civic and residential footprints',wallMoved,()=>{
  const index=new Map(),cell=x=>Math.floor(x/8);
  for(const b of obstacles){
    const {cx,cz,rotY,halfW,halfD}=b;
    const r=Math.hypot(halfW,halfD)+.5;
    const box={...b,c:Math.cos(rotY),s:Math.sin(rotY)};
    for(let i=cell(cx-r);i<=cell(cx+r);i++)for(let j=cell(cz-r);j<=cell(cz+r);j++){
      const key=i*1024+j;
      if(!index.has(key))index.set(key,[]);
      index.get(key).push(box);
    }
  }
  let min=Infinity,worst=0;
  for(const {pts} of residentialPaths)for(let j=1;j<pts.length;j++){
    const [x,z]=pts[j-1],[u,v]=pts[j];
    const length=Math.hypot(x-u,z-v),count=Math.ceil(length/.18);
    worst=Math.max(worst,Math.abs(ground(x,z)-ground(u,v))/length);
    for(let i=0;i<=count;i++){
      const a=x+(u-x)*i/count,b=z+(v-z)*i/count;
      assert.ok(isInsideHousingLimit(a,b));
      assert.ok(!CIVIC_EXCLUSIONS.some(({cx,cz,rx,rz})=>((a-cx)/rx)**2+((b-cz)/rz)**2<1));
      assert.ok(distToPolylineWithTangent(a,b,ANCIENT_STREAMS.eridanos.pts).dist>4.4);
      assert.ok(distToPolylineWithTangent(a,b,ANCIENT_STREAMS.ilissos.pts).dist>22);
      assert.ok(distToPolylineWithTangent(a,b,openDrain.pts).dist>1.6);
      for(const {cx,cz,c,s,halfW,halfD} of index.get(cell(a)*1024+cell(b))??[]){
        const w=Math.abs((a-cx)*c-(b-cz)*s)-halfW,d=Math.abs((a-cx)*s+(b-cz)*c)-halfD;
        if(w<.5&&d<.5)min=Math.min(min,Math.hypot(Math.max(0,w),Math.max(0,d)));
      }
    }
  }
  assert.ok(worst<=.461,'worst grade '+worst);
  assert.ok(min>=.38,'least clearance '+min);
});

import {routeDistances} from '../src/city/access-paths.js';
import {accessDoors,baseLandings,directCenters,directLengths,routeLengths,unservedCenters} from '../src/city/residential-paths.js';
import {buildAccessDoors} from '../src/city/access-doors.js';

test('route lengths include shared tails and reject cyclic or split paths',()=>{
  assert.deepEqual(routeDistances(residentialPaths),routeLengths);
  assert.equal(directCenters.length,directLengths.length);
  assert.ok(directLengths.some(d=>d>0));
  const trunk={pts:[[0,0],[1,0],[2,0]]},branch={pts:[[1,1],[1,0]]};
  assert.deepEqual(routeDistances([trunk,branch,{pts:[[1,0]]}]),[2,2,1]);
  assert.throws(()=>routeDistances([trunk,{pts:[[2,0],[0,0]]}]),/Cyclic/);
  assert.throws(()=>routeDistances([trunk,{pts:[[1,0],[0,1]]}]),/Conflicting/);
});

test('secondary service doors reach the shared network on a low sill or fitted stair',()=>{
  assert.ok(accessDoors.length>0);
  const group=buildAccessDoors(),routed=new Set(routedLandings);
  assert.equal(group.userData.count,accessDoors.length);
  assert.equal(group.children.length,3);
  for(const mesh of group.children){
    const {position,uv}=mesh.geometry.attributes;
    assert.equal(position.count,uv.count);
    assert.ok(position.array.every(Number.isFinite));
  }
  const seen=new Set();
  for(const [i,d] of accessDoors.entries()){
    const {faceX,faceZ,x,z,plotX,plotZ,rotY,n,rise,floor,edge}=d;
    assert.deepEqual(d,landings[baseLandings+i]);
    const match=([a,b])=>Math.hypot(a-plotX,b-plotZ)<.001;
    assert.ok(!unservedCenters.some(match),'secondary door without a route at '+[plotX,plotZ]);
    assert.ok(routed.has(baseLandings+i)||directCenters.some(match));
    assert.ok(!seen.has([plotX,plotZ].join()));
    seen.add([plotX,plotZ].join());
    const c=Math.cos(rotY),s=Math.sin(rotY);
    assert.ok(Math.hypot(faceX+s*(edge+.325*n)-x,faceZ+c*(edge+.325*n)-z)<1e-5);
    assert.ok(rise>0&&rise<=.206);
    for(const t of [-.56,0,.56]){
      const y=ground(x+s*.09-c*t,z+c*.09+s*t);
      assert.ok(floor-n*rise-y<=.207&&floor-n*rise-y>=-.006);
    }
  }
});

import {plotAccess,directPoints,auditedPlots,blockedCenters} from '../src/city/residential-paths.js';
import {crossesFootprint} from '../pipeline/narrow-passages.mjs';
import {nearIndex} from '../pipeline/side-entries.mjs';

test('all plotted access outcomes and direct starts agree with the walking graph',()=>{
  assert.equal(plotAccess.length,auditedPlots);
  assert.equal(new Set(plotAccess.map(a=>a.center.join())).size,auditedPlots);
  assert.deepEqual(plotAccess.filter(a=>a.type==='blocked').map(a=>a.center),blockedCenters);
  assert.deepEqual(plotAccess.filter(a=>a.type==='isolated'||a.type==='blocked').map(a=>a.center),unservedCenters);
  assert.equal(plotAccess.filter(a=>a.type==='side').length,accessDoors.length);
  assert.ok(plotAccess.every(a=>a.reason.length>20&&(a.type!=='isolated'||a.pocket>0)));
  const lengths=routeDistances([...residentialPaths,...directPoints.map(p=>({pts:[p]}))]);
  assert.deepEqual(lengths.slice(residentialPaths.length),directLengths);
});

test('a complete swept disc clears every corridor including the space between samples',wallMoved,()=>{
  const box={cx:0,cz:0,rotY:0,halfW:2,halfD:1};
  assert.equal(crossesFootprint(-4,0,4,0,box),true);
  assert.equal(crossesFootprint(2.55,1,2,1.55,box),false);
  assert.equal(crossesFootprint(2.53,1,2,1.53,box),true);
  const near=nearIndex(obstacles,6.01);
  for(const {pts} of residentialPaths)for(let j=1;j<pts.length;j++){
    const [x,z]=pts[j-1],[u,v]=pts[j];
    assert.ok(Math.hypot(x-u,z-v)<=12);
    for(const b of near((x+u)/2,(z+v)/2)){
      if(crossesFootprint(x,z,u,v,b))assert.fail('intersecting edge '+[x,z,u,v]+' near '+[b.cx,b.cz]);
    }
  }
});

import {AthensCollisionWorld} from '../src/core/collision_world.js';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';

test('every routed centreline clears the static walking capsule in both directions',wallMoved,()=>{
  const layout=prepareNeighborhoodPlan(),world=new AthensCollisionWorld();
  world.populateFortificationWalls();
  world.populateMonumentsAndProps({animals:false});
  world.populateStreetObstacles();
  world.populateNeighborhoodHouses(layout.houseColliders);
  world.populateNeighborhoodHouses(layout.siteBases);
  const walk=([x,z],[u,v])=>{
    const n=Math.ceil(Math.hypot(x-u,z-v)/.14);
    const dx=(u-x)/n,dz=(v-z)/n,velocity={x:dx,z:dz};
    let a=x,b=z;
    for(let i=0;i<=n;i++){
      const r=world.resolveCapsule(a,b,ground(a,b),.38,1.72,velocity);
      if(r.hitCount)assert.fail('walking contact with '+r.hitTag+' at '+[a,b]);
      a=r.x+velocity.x;
      b=r.z+velocity.z;
    }
  };
  for(const {pts} of residentialPaths)for(let j=1;j<pts.length;j++){
    walk(pts[j-1],pts[j]);
    walk(pts[j],pts[j-1]);
  }
  for(const p of directPoints)walk(p,p);
});
