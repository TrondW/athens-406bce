import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {checkRecords,stations,barrierAtlas,nearestEdge} from '../tools/household-barriers.mjs';
import {servicePath} from '../tools/household-routes.mjs';
import {ATTIC_SHORES,ATTIC_PORTS,coastDistance} from '../src/geo/attic-coast.js';
import {wgs84ToENU} from '../src/geo/enu.js';
import {digest,evidence,needs,optional,record,snapshot} from './support/evidence.mjs';
const raw=readFileSync('docs/Reconstruction.html');
const d=JSON.parse(raw.toString().split('id="data">')[1].split('</script>')[0]);
const measured=evidence('provision-barriers-2000-20261219.json'),view=evidence('provision-atlas-view.mjs'),binding=evidence('service-atlas-binding.mjs');
const receipt=record(measured);
const {serviceAtlasMatches,verified}=await optional(binding),{route}=await optional(view,binding);
const sha=s=>createHash('sha256').update(s).digest('hex');
const subset={finds:d.finds.slice(0,1),scene:{roads:[]}};
test('rejects reversed world axes, duplicated records, broken linework and orphan road citations',()=>{
 const sample=structuredClone(subset);
 sample.finds[0].marker.wgs84.reverse();assert.throws(()=>checkRecords(sample));
 assert.throws(()=>checkRecords({...subset,finds:[...subset.finds,...subset.finds]}));
 sample.finds[0].marker.geometry=[];assert.throws(()=>checkRecords(sample));
 assert.throws(()=>checkRecords({...subset,scene:{roads:[{refs:['unknown']}]}}));
 assert.throws(()=>barrierAtlas('stale',{manifest:{inputs:{'docs/Reconstruction.html':'aaa'}}}));
});
test('round trips all register points independently of scene offsets and keeps records with no location unplaced',()=>{
 const r=checkRecords(d);assert.equal(r.records,d.finds.length);
 assert.equal(r.located+r.missing.length,d.finds.length);
 assert.ok(r.maxRoundTripMetres<.001);
 const src=new Set(d.sources.map(s=>s.id));
 for(const f of d.finds)assert.ok(f.sources.length&&f.sources.every(id=>src.has(id)));
});
test('map retains entire coast, water centres offshore, viewpoints ashore and exact model marker geometry',()=>{
 for(const [id,p] of Object.entries(ATTIC_PORTS)){
  assert.ok(coastDistance(...p.center)<0&&coastDistance(...p.viewpoint)>0);
  assert.deepEqual(d.finds.find(r=>r.id==='harbour-'+id).marker.point,p.center);
 }
 // Mirror the south-only closing edge used for the sea fill in map space.
 const [main,...islands]=ATTIC_SHORES;
 function inside(x,z,poly){
  let sea=false;
  for(let i=0;i<poly.length;i++){
   const [a,b]=poly[i],[c,e]=poly[(i+1)%poly.length];
   if((b>z)!==(e>z)&&x<a+(z-b)*(c-a)/(e-b))sea=!sea;
  }
  return sea;
 }
 const wet=[...main,[main[0][0],main.at(-1)[1]]];
 let count=0;
 for(let x=-9387;x<1000;x+=67)for(let z=1021;z<5800;z+=51){
  const sd=coastDistance(x,z);if(Math.abs(sd)<.001)continue;
  assert.equal(inside(x,z,wet)&&!islands.some(loop=>inside(x,z,loop)),sd<0,[x,z].join());count++;
 }
 assert.ok(count>14000);
});
test('the walks of 19 December were drawn on the coast of the model and keep each independent reason',needs(measured,view,binding),()=>{
 assert.equal(digest(measured),'e2176be72cef46227ed8fcaccffb6a81ed0bfa2e304afaa545c8877d434dfa33');
 assert.deepEqual(receipt.coast.shores,ATTIC_SHORES);
 assert.ok(!serviceAtlasMatches(sha(raw),sha(raw)));
 const {network}=d.scene.life;
 assert.equal(receipt.events.length,337);
 assert.equal(new Set(receipt.events.map(r=>r.seq)).size,337);
 let n=0;
 for(const r of receipt.events){
  assert.deepEqual(route(network,r.i,r.k),servicePath(network,r.i,r.k));
  if(r.status==='shared endpoint')assert.equal(r.marks.length,0);
  for(const m of r.marks){
   const [x,,z]=wgs84ToENU(m.ll[1],m.ll[0]);
   assert.ok(Math.hypot(x-m.xz[0],z-m.xz[1])<.0015);n++;
  }
 }
 assert.equal(n,399);assert.equal(receipt.changed.length,4);
 assert.ok(receipt.events.some(r=>r.status==='contact'&&r.air&&r.marks.every(m=>m.kind==='ground')));
 assert.throws(()=>route({starts:[[0]],onward:[[0]],points:[[0,0]]},0,0));
});
const dated=snapshot({made:'19 December',tool:'tools/household-barriers.mjs',
 sources:()=>({'docs/Reconstruction.html':verified,'src/geo/attic-coast.js':receipt.coast.sha})},measured,binding);
test('rendered routes match the service graph and the register the walks were measured on',dated,()=>{
 assert.ok(serviceAtlasMatches(receipt.digest,sha(raw)));
 assert.deepEqual(checkRecords(d),receipt.records);
 const {parcels,network}=d.scene.life;
 for(const r of receipt.events){
  assert.deepEqual([r.j,r.m],r.k<5?parcels[r.i][14][r.k]:network.goods[r.k-5][r.i]);
  if(r.status==='shared endpoint')assert.equal(servicePath(network,r.i,r.k).length,1);
 }
});
test('a nearby axis is a reference only and a missing coordinate cannot create a pin',()=>{
 const road={id:'test',pts:[[0,0],[0,0],[2,0]]};
 assert.deepEqual(nearestEdge([5,4],[road]),{id:'test',distance:5,segment:1});
 assert.throws(()=>stations({contacts:{stone:{hits:3,x:NaN,z:2}}}));
 assert.throws(()=>stations({jump:.4,at:[0,1,3,4,133]}));
 assert.deepEqual(stations({status:'shared endpoint'}),[]);
 assert.equal(stations({status:'stopped',obstruction:[0,2],contacts:{cart:{hits:3,x:0,z:1}},jump:.25,at:[0,9,1,.75,21]}).length,3);
});
