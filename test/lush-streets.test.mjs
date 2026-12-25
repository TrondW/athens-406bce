import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {addHouseIvy,climbableFronts} from '../src/city/house-ivy.js';
import {lushSites} from '../src/city/lush-streets.js';
import {climberShape} from '../src/plants/climbers.js';
import {cityPlan} from '../src/city/city-plan.js';
import {blossoms} from '../src/city/public-places.js';
import {placeAt} from '../src/city/place-index.js';
import {hills,planHillTile} from '../src/world/hill-herbs.js';
import {queryNearestRoad} from '../src/city/athens_master_plan.js';
import {Group} from 'three';

const {fetch}=globalThis;
try{globalThis.fetch=async path=>new Response(readFileSync(new URL('..'+path,import.meta.url)));await loadAthensTerrain()}finally{globalThis.fetch=fetch}
const {archetypes,placements}=prepareNeighborhoodPlan();
addHouseIvy(new Group(),archetypes,placements);
const sites=lushSites(heightAt);

test('street planting is plentiful, repeatable and leaves the way open',()=>{
  const n={};for(const s of sites)n[s.shape]=(n[s.shape]??0)+1;
  assert.ok(climbableFronts.length>3000&&n.wall+n.slim>2500&&n.spill+n.lean>4000&&n.spire>800&&n.swag>400,JSON.stringify(n));
  assert.deepEqual(lushSites(heightAt),sites);
  const streets=placeAt(cityPlan().streets.map(({pts:[a,b],width})=>({x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,yaw:Math.atan2(a[1]-b[1],b[0]-a[0]),w:Math.hypot(b[0]-a[0],b[1]-a[1])/2,d:width/2-.8})));
  for(const s of sites){
    assert.ok([s.x,s.y,s.z,s.yaw].every(Number.isFinite));
    // Anything rooted at the ground keeps out of the middle of a street.
    if(s.shape==='spire')assert.equal(streets(s.x,s.z).length,0,JSON.stringify(s));
    if(s.shape.endsWith('swag'))assert.ok(s.y-heightAt(s.x,s.z)>2.6,'a vine hangs too low');
  }
});

test('a climber on a house front grows out of the ground, not out of the masonry (B209, B211)',()=>{
  const fronts=sites.filter(s=>s.shape==='wall'||s.shape==='slim');
  for(const s of fronts)assert.ok(s.drop<=1.75&&Math.abs(s.y-s.drop-heightAt(s.x+.36*Math.sin(s.yaw),s.z+.36*Math.cos(s.yaw)))<1e-6);
  assert.ok(fronts.filter(s=>s.drop>.05).length>.9*fronts.length);
});

test('growth does not stand in the older planting',()=>{
  const old=blossoms();
  for(const s of sites.filter((s,i)=>i%7===0&&!s.shape.endsWith('swag')))assert.ok(!old.some(f=>Math.hypot(f.x-s.x,f.z-s.z)<1));
});

test('each climber is cheap and the distant form keeps its outline',()=>{
  for(const id of new Set(sites.map(s=>[s.kind,s.shape,s.seed].join()))){
    const [kind,shape,seed]=id.split(','),{near,far}=climberShape(kind,shape,+seed),count=near.index.count/3;
    assert.ok(count<2400&&far.index.count/3<=184,id+' '+count);
    for(const k of ['x','y'])assert.ok(Math.abs(far.boundingBox.max[k]-near.boundingBox.max[k])<.8,id);
  }
});

test('the hills carry thyme and asphodel clear of the roads',()=>{
  for(const h of hills){
    const all=[];
    for(let i=Math.floor((h.x-60)/16);i<(h.x+60)/16;i++)for(let j=Math.floor((h.z-60)/16);j<(h.z+60)/16;j++)all.push(...planHillTile(i,j,16,heightAt));
    assert.ok(all.filter(p=>p.kind==='cushion').length>60&&all.some(p=>p.kind==='asphodel'),h.id);
    for(const p of all.filter((_,i)=>i%9===0))assert.ok(queryNearestRoad(p.x,p.z).clearance>=.9);
  }
});
