// The Doric temple south of the Olympieion stands on a level court with all its steps in view (B229).
import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCity} from './support/city-rig.mjs';
const {world,soil}=await buildCity({trees:false});
const {atticaGround}=await import('../src/world/attica-ground.js'),{heightAt}=await import('../src/world/athens_heightfield.js'),{bearingToRotY}=await import('../src/geo/enu.js');
const {MONUMENTS_406BCE}=await import('../src/data/monuments_406bce.js'),{court,courtLevel,courtSides,delphinionCourt}=await import('../src/world/delphinion-court.js');
const s=MONUMENTS_406BCE.apollo_delphinios,r=bearingToRotY(s.bearingDeg),c=Math.cos(r),n=Math.sin(r),at=(u,v)=>[s.enu[0]+u*c+v*n,s.enu[1]-u*n+v*c],survey=(u,v)=>heightAt(...at(u,v)),T=courtLevel(survey);

test('no soil comes through the paving',()=>{
  for(let u=-court.half;u<=court.half;u+=1)for(let v=court.back;v<=court.front;v+=1){const y=atticaGround(...at(u,v),soil);assert.ok(y<T-.02,`${u},${v}: ${(y-T).toFixed(2)}`)}
});
test('the wall reaches into the soil on every side',()=>{
  const {mesh,bed}=delphinionCourt({ground:(u,v)=>survey(u,v)-(T-court.deep),W:s.W,L:s.L,steps:{count:3,rise:.5,tread:.7},porch:{width:5,riser:.25,tread:.42}});
  const p=mesh.geometry.attributes.position;let nan=0;for(let i=0;i<p.array.length;i++)if(!Number.isFinite(p.array[i]))nan++;assert.equal(nan,0);assert.ok(p.count<170000,p.count+' corners');
  for(const v of [-18,-6,6,18,24]){let low=Infinity;for(let i=0;i<p.count;i++)if(p.getX(i)<-court.half+.3&&Math.abs(p.getZ(i)-v)<1)low=Math.min(low,p.getY(i));assert.ok(low<survey(-court.half,v)-(T-court.deep),'west '+v)}
  assert.ok(bed.userData.walkable);
});
test('the way up the stair is free, the wall and the altar are not',()=>{
  const hit=(u,v,y)=>{const h=world.resolveCapsule(...at(u,v),y,.3,1.6);return h.hitCount?h.hitTag:null},free=(u,v,y)=>!hit(u,v,y);
  for(let u=4;u<18;u+=.5)assert.equal(hit(u,court.gate,u>court.half?survey(u,court.gate):T),null,'stair '+u);
  assert.ok(!free(...court.altar,T));assert.ok(!free(-court.half+.2,0,survey(-court.half,0)));assert.equal(courtSides().length,5);
});
