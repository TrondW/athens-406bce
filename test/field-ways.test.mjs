// Lanes, paths and gateways of the tended plots stay free of shrubs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
globalThis.fetch=async u=>new Response(readFileSync(new URL('..'+String(u).split('?')[0],import.meta.url)));
const {loadAthensTerrain}=await import('../src/world/athens_heightfield.js');await loadAthensTerrain();
const {clearFieldWays,fieldWays,onFieldWay}=await import('../src/world/field-ways.js');
const G=await import('../src/world/garden-plan.js'),F=await import('../src/world/fruit-plan.js');
const {fields,onFieldPath,waysideTufts}=await import('../src/world/wayside-plan.js');
const {growth}=await import('../src/world/pasture-plan.js');
const {greatGrove}=await import('../src/world/great-grove-plan.js');

test('every plot has its ways, and each gateway is open on both sides',()=>{
  for(const id of ['grove-way-in','grove-lane','vineyard-lane','vineyard-path','fruit-lane','fold-gate'])assert.ok(fieldWays.some(w=>w.id===id),id);
  for(const g of G.gardens)for(const d of [-1.5,0,1.5,3.5])assert.ok(onFieldWay(...G.gardenPoint(g,g.gate[0],g.gate[1]*(g.d/2+d))),g.id+d);
  for(const u of [-1.5,0,1.5])assert.equal(onFieldWay(...F.fruitPoint(F.orchard.w/2+u,F.orchard.gate))?.id,'fruit-lane');
  for(const f of fields)assert.ok(onFieldPath(f,...(fieldWays.find(w=>w.id==='wayside-path-'+f.id).pts[1])));
  for(const w of fieldWays)for(const p of w.pts)assert.ok(p.every(Number.isFinite),w.id);
});
test('a shrub sown along every way is taken out, its neighbours stay',()=>{
  for(const {id,pts,half} of fieldWays){
    const line=pts.slice(1).flatMap(([x,z],i)=>[0,.25,.5,.75,1].map(t=>({x:pts[i][0]+(x-pts[i][0])*t,z:pts[i][1]+(z-pts[i][1])*t,sx:1})));
    const far={x:pts[0][0]+500,z:pts[0][1]+3000,sx:1},spots=[...line,far];
    assert.equal(clearFieldWays(spots),line.length,id);assert.deepEqual(spots,[far]);
    assert.ok(half<=(id.startsWith('farm-track-')?4:2.6),id); // the roads run on into the country among the farm tracks
  }
});
test('the plants that the plots set themselves leave the ways open',()=>{
  const plants=[...F.fruitTrees(),...G.gardenTrees(),...growth().thorns,...waysideTufts(),...greatGrove().trees??[]];
  assert.ok(plants.length>300);
  assert.deepEqual(plants.filter(p=>onFieldWay(p.x,p.z)).map(p=>`${p.kind} ${p.x.toFixed(1)},${p.z.toFixed(1)} on ${onFieldWay(p.x,p.z).id}`),[]);
});
test('all shrub lists of the wild scatter go through the rule before they are drawn',()=>{
  const s=readFileSync(new URL('../src/world/athens_flora.js',import.meta.url),'utf8'),i=s.indexOf('clearFieldWays(spots)'),drawn=s.indexOf('...shrub02HeroSpots, ...shrub03HeroSpots, ...streetShrub01Spots]');
  assert.ok(i>0&&drawn>i);
  const list=s.slice(s.lastIndexOf('for(const spots of [',i),i);
  for(const n of ['maquis.spots','lavender.spots','cardMaquisSpots','cardLavenderSpots','shrub02HeroSpots','shrub03HeroSpots','streetShrub01Spots','lavender03HeroSpots','beds.capers'])assert.ok(list.includes(n),n);
});
