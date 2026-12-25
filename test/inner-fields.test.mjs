// The land inside the city wall behind the last houses is used, and belongs to the town.
import test,{before} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {isInsideThemistocleanWall as inside,THEMISTOCLEAN_WALL_RING as ring,distToPolylineWithTangent} from '../src/city/athens_master_plan.js';
import {townAt} from '../src/world/plain-layout.js';
import * as P from '../src/world/inner-fields-plan.js';
import {innerBeasts,innerPosts} from '../src/living/inner-folk.js';
import {innerHuts} from '../src/data/inner-fields.js';
import {cityPlan} from '../src/city/city-plan.js';
import {residentialPaths} from '../src/city/residential-paths.js';

let ground;
before(async()=>{
  const fetch=globalThis.fetch;
  globalThis.fetch=async p=>{const b=fs.readFileSync(new URL('..'+(String(p)[0]==='/'?'':'/')+String(p).replace(/^\.\//,''),import.meta.url));return new Response(b.buffer.slice(b.byteOffset,b.byteOffset+b.length))};
  const {loadAthensTerrain,heightAt}=await import('../src/world/athens_heightfield.js');await loadAthensTerrain();globalThis.fetch=fetch;ground=heightAt;
});

test('the shader knows the city by its wall and not by a circle',()=>{
  let checked=0;
  for(let x=-1300;x<=660;x+=7)for(let z=-1070;z<=620;z+=7){
    const d=distToPolylineWithTangent(x,z,ring,true).dist;if(d<20)continue;checked++;
    assert.equal(townAt(x,z),inside(x,z)?1:0,`${x},${z}`);
  }
  assert.ok(checked>40000);
});
test('no harvest field of the plain lies inside the wall',async()=>{
  const {fieldLayout}=await import('../src/world/basin-fields.js');
  for(let i=-28;i<16;i++)for(let j=-24;j<16;j++){const f=fieldLayout(i,j,ground);if(f)assert.ok(!inside(f.x,f.z),`${f.x},${f.z}`)}
});
test('no wide meadow is left behind the western houses',()=>{
  // Free of house, street, plot, lane and wall for 22 metres round: allowed only on the hills.
  const lots=cityPlan().lots,empty=[];
  for(let x=-1290;x<-930;x+=6)for(let z=-330;z<520;z+=6){
    if(!inside(x,z)||distToPolylineWithTangent(x,z,ring,true).dist<22||P.inInnerField(x,z,22))continue;
    if(lots.some(h=>Math.hypot(h.x-x,h.z-z)<Math.hypot(h.w,h.d)+22))continue;
    const slope=Math.hypot(ground(x+4,z)-ground(x-4,z),ground(x,z+4)-ground(x,z-4))/8;
    if(slope>.2||Math.hypot(x+998,z+242)<48||residentialPaths.some(p=>distToPolylineWithTangent(x,z,p.pts).dist<22))continue;
    empty.push([x,z]);
  }
  assert.ok(empty.length<=30,`${empty.length*36} m2 empty: ${empty.join(' ')}`);
});
test('plots leave the wall, the houses and the lanes free',()=>{
  assert.ok(P.plots.length>200&&new Set(P.plots.map(f=>f.use)).size===9);
  const lots=cityPlan().lots;
  for(const f of P.plots)for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1],[0,0]]){
    const [x,z]=P.plotPoint(f,a*f.w,b*f.d);
    assert.ok(inside(x,z)!==f.outer&&distToPolylineWithTangent(x,z,ring,true).dist>13,`${f.use} ${x},${z}`);
    for(const h of lots){const c=Math.cos(h.yaw),s=Math.sin(h.yaw),u=x-h.x,v=z-h.z;assert.ok(Math.abs(c*u-s*v)>h.w||Math.abs(s*u+c*v)>h.d,`${f.use} in a house at ${x},${z}`)}
  }
  for(const {from,to} of P.innerFences())assert.ok(!P.onInnerWay((from[0]+to[0])/2,(from[1]+to[1])/2,.5));
  for(const t of P.innerTrees())assert.ok(!P.onInnerWay(t.x,t.z,.3));
});
test('people, animals and huts keep to their plots',()=>{
  const at=(x,z)=>P.plots.find(f=>{const [u,v]=P.plotLocal(f,x,z);return Math.abs(u)<=f.w+.01&&Math.abs(v)<=f.d+.01});
  assert.ok(innerPosts().length>40&&innerBeasts().length>30&&innerHuts.length>30);
  for(const g of innerPosts())for(const p of g.people)assert.ok(at(p.x,p.z));
  for(const [,x,z] of innerBeasts())assert.equal(at(x,z).use,'pasture');
  for(const [x,z] of innerHuts)assert.equal(at(x,z).use,'camp');
});
