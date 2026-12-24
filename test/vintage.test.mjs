// The vineyard west of the wall: free of roads and walls, workable rows, sane geometry.
import {whole} from '../src/core/in-steps.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
const {extent,fieldEdgeTrees,inVintage,lane,platform,vines,vintageLocal,vintagePoint,vintageSward,walls,workers}=await import('../src/world/vintage-plan.js');
const {LONG_WALLS,distToPolylineWithTangent,isCivicOrWaterExcluded,isInsideThemistocleanWall,queryNearestRoad}=await import('../src/city/athens_master_plan.js');
const {onTilledLand}=await import('../src/world/tilled-land.js');

test('the plot is clear of roads, walls and water',()=>{
  const list=vines();assert.ok(list.length>3800&&list.length<4800);
  for(let i=0;i<list.length;i+=7){
    const {x,z,u}=list[i];
    assert.ok(queryNearestRoad(x,z).clearance>3,`${x},${z}`);assert.ok(!isInsideThemistocleanWall(x,z)&&!isCivicOrWaterExcluded(x,z,2));
    assert.ok(Object.values(LONG_WALLS).every(w=>distToPolylineWithTangent(x,z,w).dist>20));
    assert.ok(Math.abs(u-lane)>2.5&&inVintage(x,z)&&onTilledLand(x,z));
  }
  for(const run of walls)for(const p of run)assert.ok(queryNearestRoad(...vintagePoint(...p)).clearance>2);
});
test('paths and yard are bare, rows are hoed, open country is left alone',()=>{
  assert.equal(vintageSward(...vintagePoint(lane,60)),0);assert.equal(vintageSward(...vintagePoint(80,30)),0);
  assert.ok(vintageSward(...vintagePoint(40,50))<=.2);assert.equal(vintageSward(...vintagePoint(40,190)),undefined);
  const [u,v]=vintageLocal(...vintagePoint(31,77));assert.ok(Math.hypot(u-31,v-77)<.1);
});
test('fig trees stand nine feet from the boundary, others five',()=>{
  for(const {x,z,kind} of fieldEdgeTrees()){const [u,v]=vintageLocal(x,z),d=Math.min(u-extent.u[0],extent.u[1]-u,v-extent.v[0],extent.v[1]-v);assert.ok(d>(kind==='fig'?2.7:1.5),kind)}
});
test('nobody stands in a vine or on the lane without need',()=>{
  for(const w of workers)if(w.role==='picker'){assert.ok(vines().every(q=>Math.hypot(q.x-w.x,q.z-w.z)>.35),`${w.u},${w.v}`);assert.ok(Math.abs(w.u-lane)>3)}
  assert.ok(vines().every(q=>Math.hypot(q.u-platform.u,q.v-platform.v)>3));
});
test('the scene builds with light far forms',async()=>{
  const {growVintage}=await import('../src/world/vintage.js');let group;
  whole(()=>growVintage({engine:{addWorld(g){group=g}},ground:(x,z)=>40+.05*x,collisionWorld:null}));
  // Most parts are empty from any one spot: each vine is drawn in one form only.
  assert.ok(group.children.length<85);
  for(const o of group.children)if(/gobelet|staked/.test(o.name))assert.equal(o.castShadow,/-shade/.test(o.name),o.name);
  group.traverse(o=>{
    if(!o.isMesh)return;
    const p=o.geometry.attributes.position,n=(o.geometry.index?.count??p.count)/3;
    for(const v of p.array)assert.ok(Number.isFinite(v),o.name);
    if(/-hill|far/.test(o.name))assert.ok(n<=20,o.name+' '+n);
    if(o.isInstancedMesh)assert.ok(o.instanceMatrix.count>0);
  });
});
test('the city wall hides the vineyard from the orchard, not from outside',async()=>{
  globalThis.fetch=async p=>new Response((await import('node:fs')).readFileSync(new URL('..'+p,import.meta.url)));
  const {heightAt,loadAthensTerrain}=await import('../src/world/athens_heightfield.js');await loadAthensTerrain();
  const {outline,wallSight}=await import('../src/world/wall-sight.js'),hidden=wallSight(outline(extent,vintagePoint,heightAt,6)),from=(x,z,h=1.7)=>hidden(x,heightAt(x,z)+h,z);
  assert.equal(from(-1004,-239),true);assert.equal(from(-1004,-239,60),false);assert.equal(from(-1100,-300),false);assert.equal(from(-1199,-363),false);
});
