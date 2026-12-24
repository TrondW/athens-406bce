// Pasture, threshing floor and kitchen gardens: free ground, order and light geometry.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {whole} from '../src/core/in-steps.js';
globalThis.fetch=async u=>new Response(readFileSync(new URL('..'+String(u).split('?')[0],import.meta.url)));
const {loadAthensTerrain,heightAt}=await import('../src/world/athens_heightfield.js');await loadAthensTerrain();
const {ANCIENT_STREAMS,distToPolylineWithTangent,isCivicOrWaterExcluded,isInsideThemistocleanWall,queryNearestRoad}=await import('../src/city/athens_master_plan.js');
const {plantingClearance}=await import('../src/world/house-clearance.js');
const {publicWells}=await import('../src/city/civic-fixtures.js');
const G=await import('../src/world/garden-plan.js'),P=await import('../src/world/pasture-plan.js');
const {tilledSward}=await import('../src/world/tilled-land.js');
const dry=(x,z,d)=>Object.values(ANCIENT_STREAMS).every(s=>distToPolylineWithTangent(x,z,s.pts).dist>s.width/2+d);

test('gardens lie inside the wall, off roads, houses and water',()=>{
  const vacant=plantingClearance();
  for(const g of G.gardens)for(let u=-g.w/2;u<=g.w/2;u+=1)for(let v=-g.d/2;v<=g.d/2;v+=1){
    const [x,z]=G.gardenPoint(g,u,v);
    assert.ok(isInsideThemistocleanWall(x,z)&&queryNearestRoad(x,z).clearance>.4&&dry(x,z,1.5)&&!isCivicOrWaterExcluded(x,z,0),`${g.id} ${u},${v}`);
    assert.ok(vacant(x,z,.2),`house at ${g.id} ${u},${v}`);
  }
});
test('gardens are near water and trees keep Solon’s distance',()=>{
  for(const g of G.gardens){
    const water=Math.min(distToPolylineWithTangent(...g.at,ANCIENT_STREAMS.eridanos.pts).dist,...publicWells.map(w=>Math.hypot(w.x-g.at[0],w.z-g.at[1])));
    assert.ok(water<45,g.id+' '+water);
  }
  for(const {x,z,kind} of G.gardenTrees()){const g=G.gardenAt(x,z),[u,v]=G.gardenLocal(g,x,z);assert.ok(Math.min(g.w/2-Math.abs(u),g.d/2-Math.abs(v))>(kind==='fig'?2.7:1.5),kind)}
});
test('crops grow on beds, never in a channel or path',()=>{
  const list=G.gardenPlants();assert.ok(list.length>2500&&list.length<6000,list.length);
  for(const p of list){assert.ok(['bed','rim'].includes(G.relief(p.garden,G.bedsOf(p.garden),p.u,p.v).kind),`${p.kind} ${p.u},${p.v}`);assert.equal(tilledSward(p.x,p.z),0)}
  assert.ok(new Set(list.map(p=>p.kind)).size>=11);
});
test('pasture is outside the wall and dry; bushes leave the paths open',()=>{
  const {thorns,weeds}=P.growth();assert.ok(thorns.length>250);
  for(const q of [...thorns,...weeds]){assert.ok(!isInsideThemistocleanWall(q.x,q.z)&&queryNearestRoad(q.x,q.z).clearance>2&&dry(q.x,q.z,6)&&!P.onTrack(q.x,q.z)&&!P.atFold(q.x,q.z))}
  for(const s of P.flock)assert.ok(thorns.every(t=>Math.hypot(t.x-s.x,t.z-s.z)>.7*t.scale));
  assert.equal(tilledSward(...P.fold.at),0);assert.equal(tilledSward(...P.threshing.at),0);
});
test('the threshing floor is level',()=>{
  const [x,z]=P.threshing.at,h=heightAt(x,z);
  for(let i=0;i<24;i++)assert.ok(Math.abs(heightAt(x+P.threshing.r*Math.cos(i),z+P.threshing.r*Math.sin(i))-h)<.15);
});
test('both scenes build with finite geometry and light far forms',async()=>{
  const {growPasture}=await import('../src/world/pasture-land.js'),{growKitchenGardens}=await import('../src/world/kitchen-gardens.js');
  for(const grow of [growPasture,growKitchenGardens]){
    let group;whole(()=>grow({engine:{addWorld(g){group=g}},ground:heightAt,collisionWorld:null}));
    assert.ok(group.children.length<90,group.children.length);
    group.traverse(o=>{if(!o.isMesh)return;const p=o.geometry.attributes.position,n=(o.geometry.index?.count??p.count)/3;
      for(const v of p.array)assert.ok(Number.isFinite(v),o.name);if(/hill/.test(o.name)||/crop.*-mid/.test(o.name))assert.ok(n<=26,o.name+n)});
  }
});
