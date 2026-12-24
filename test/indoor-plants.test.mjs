// Nothing grows inside a building that has a floor: temples, stoas, halls,
// the rooms of the excavated houses and of the larger houses.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const {fetch}=globalThis;globalThis.fetch=async p=>new Response(readFileSync(new URL('..'+p,import.meta.url)));
const {loadAthensTerrain,heightAt}=await import('../src/world/athens_heightfield.js');await loadAthensTerrain();globalThis.fetch=fetch;
const {plantingClearance}=await import('../src/world/house-clearance.js');
const {indoors,publicHalls,rooms}=await import('../src/city/roofed-rooms.js');
const {MONUMENTS_406BCE:monuments}=await import('../src/data/monuments_406bce.js');
const {asclepieionPlan}=await import('../src/arch/asclepieion.js');
const {bearingToRotY}=await import('../src/geo/enu.js');

test('the common clearance refuses every roofed floor',()=>{
  const vacant=plantingClearance();let asked=0;
  for(const ring of rooms()){
    const x=ring.map(q=>q[0]),z=ring.map(q=>q[1]),box=[Math.min(...x),Math.max(...x),Math.min(...z),Math.max(...z)];
    for(let a=box[0];a<box[1];a+=.9)for(let b=box[2];b<box[3];b+=.9)if(indoors(a,b)){asked++;for(const tree of [false,true])assert.ok(!vacant(a,b,.1,tree,true),a+','+b)}
  }
  assert.ok(asked>9000&&publicHalls().length>18,asked+' points');
  // The four dining rooms of the Asklepieion, where two bushes had come up.
  const m=monuments.asclepieion,a=bearingToRotY(m.bearingDeg),[x,z]=m.westPorch.enu;
  for(const r of asclepieionPlan().rooms)assert.ok(indoors(x+r.x*Math.cos(a)+r.z*Math.sin(a),z-r.x*Math.sin(a)+r.z*Math.cos(a)));
});
test('and no list of plants puts one there',async()=>{
  const {cityGardens}=await import('../src/world/city-gardens.js'),{lushSites}=await import('../src/city/lush-streets.js'),{gardenPlants,gardenTrees}=await import('../src/world/garden-plan.js');
  const {grandTrees}=await import('../src/city/grand-garden-plan.js');
  // Street herbs and hill growth ask the clearance or underRoof while the
  // page runs, so the first test covers them and this one the fixed lists.
  const lists={gardens:cityGardens(heightAt,()=>false).trees,kitchen:gardenPlants(),kitchenTrees:gardenTrees(),streets:lushSites(heightAt),grand:grandTrees(heightAt)};
  let n=0;
  for(const [name,list] of Object.entries(lists))for(const p of list){if(!Number.isFinite(p.x+p.z))continue;n++;assert.ok(!indoors(p.x,p.z),name+' '+p.kind+' at '+p.x.toFixed(1)+','+p.z.toFixed(1))}
  assert.ok(n>15000,n+' plants');
});
