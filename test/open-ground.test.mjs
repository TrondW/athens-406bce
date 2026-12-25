// The open strips between the houses have a use, and what stands there is in
// nobody's way: houses, doors, paths, streets, trunks and other things.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
const {fetch}=globalThis;globalThis.fetch=async p=>new Response(readFileSync(new URL('..'+p,import.meta.url)));
const {loadAthensTerrain,heightAt}=await import('../src/world/athens_heightfield.js');await loadAthensTerrain();globalThis.fetch=fetch;
const {openPlaces,openGroundPosts,openGroundBeasts,openGroundTrees,openGroundWear}=await import('../src/city/open-ground.js');
const {anchors,cityPlan,corners,overlap}=await import('../src/city/city-plan.js'),{residentialTreeReserve}=await import('../src/world/house-clearance.js');
const {prepareNeighborhoodPlan}=await import('../src/city/athens_neighborhoods.js'),{greenness}=await import('../src/world/green-ground.js');
const {placeShape}=await import('../src/city/place-shapes.js'),{openSizes,openSolids}=await import('../src/world/open-ground-kit.js');
const {isInsideThemistocleanWall}=await import('../src/city/athens_master_plan.js');
const {offGround}=await import('../src/city/open-ground.js');
const all=openPlaces(),box=b=>({x:b.cx,z:b.cz,yaw:b.rotY??0,w:b.halfW,d:b.halfD});

test('every use is found in the city, no two places overlap, and the ground bears them',()=>{
  assert.ok(all.length>600);for(const use of Object.keys(openSizes))assert.ok(all.filter(o=>o.use===use).length>12,use);
  for(const [i,a] of all.entries()){
    assert.ok(isInsideThemistocleanWall(a.x,a.z),a.id);
    for(let j=i+1;j<all.length&&all[j].x-a.x<14;j++)assert.ok(!overlap(a,all[j]),a.id+' on '+all[j].id);
    const h=corners(a).map(p=>heightAt(...p));assert.ok(Math.max(...h)-Math.min(...h)<1.5,a.id);
  }
});
test('no yard hangs over a bank or a dip: its floor lies on the ground as drawn (B249)',()=>{
  assert.deepEqual(all.filter(o=>offGround(o)>.36).map(o=>o.id+' '+o.use+' '+offGround(o).toFixed(2)),[]);
});
test('houses, doors and the ways to them stay free',()=>{
  const plan=prepareNeighborhoodPlan(),onPath=residentialTreeReserve();
  const streets=cityPlan().streets.map(({pts:[a,b],width:w})=>({id:'a street',x:(a[0]+b[0])/2,z:(a[1]+b[1])/2,yaw:Math.atan2(a[1]-b[1],b[0]-a[0]),w:Math.hypot(b[0]-a[0],b[1]-a[1])/2,d:w/2}));
  const solid=[...streets,...cityPlan().lots,...anchors.filter(a=>!a.bare),...[...plan.siteBases.filter(b=>b.halfW&&!String(b.id).startsWith('open-ground')),...plan.yardBases,...plan.stairBases].map(box)];
  for(const o of all){
    for(const b of solid)if(b.id==='a street'||Math.abs(b.x-o.x)<30&&Math.abs(b.z-o.z)<30)assert.ok(!overlap(o,b),o.id+' '+o.use+' on '+(b.id??JSON.stringify([b.x,b.z,b.yaw,b.w,b.d,b.bare])));
    for(const [x,z] of [...corners(o),[o.x,o.z]])assert.ok(!onPath(x,z,false),o.id+' on a path');
    for(const l of plan.landings)if(Math.abs(l.x-o.x)<15&&Math.abs(l.z-o.z)<15)assert.ok(!overlap(o,{x:l.x+Math.sin(l.rotY)*1.2,z:l.z+Math.cos(l.rotY)*1.2,yaw:l.rotY,w:.6,d:1}),o.id+' before '+l.door);
  }
});
test('nothing solid stands on the way from a door to the street',async()=>{
  const {residentialPaths}=await import('../src/city/residential-paths.js'),{crossesFootprint}=await import('../pipeline/narrow-passages.mjs'),{openGroundSolids}=await import('../src/city/open-ground.js');
  const cell=new Map();for(const b of openGroundSolids()){const r=Math.hypot(b.w,b.d)+.5;for(let i=Math.floor((b.x-r)/16);i<=(b.x+r)/16;i++)for(let j=Math.floor((b.z-r)/16);j<=(b.z+r)/16;j++){const k=i+','+j;if(!cell.has(k))cell.set(k,[]);cell.get(k).push({id:b.id,cx:b.x,cz:b.z,rotY:b.yaw,halfW:b.w,halfD:b.d})}}
  const barred=new Set();for(const {pts} of residentialPaths)for(let q=1;q<pts.length;q++){const [a,b]=[pts[q-1],pts[q]];for(let i=Math.floor(Math.min(a[0],b[0])/16);i<=Math.max(a[0],b[0])/16;i++)for(let j=Math.floor(Math.min(a[1],b[1])/16);j<=Math.max(a[1],b[1])/16;j++)for(const o of cell.get(i+','+j)??[])if(crossesFootprint(...a,...b,o,.32))barred.add(o.id)}
  assert.deepEqual([...barred],[]);
});
test('nothing stands where the game sets somebody, nor in the working space of kilns, ovens, stairs, doors and wells',async()=>{
  const {gameSpots,workingSpace,gap,SPOT}=await import('../tools/kept-clear.mjs'),spots=await gameSpots(),space=await workingSpace(prepareNeighborhoodPlan()),wrong=[];
  // The places it must know of, two of the forty, and the middle of the court, which is worked out.
  for(const [x,z] of [[-261.1,-298.8],[-270,-320],[-229.39,-436.1]])assert.ok(spots.some(p=>Math.hypot(p.x-x,p.z-z)<.2),'not found: '+x+','+z);
  for(const what of ['kiln','street oven','bakery oven','stair','door','well','forge'])assert.ok(space.some(b=>b.what===what),what);
  for(const o of all){
    for(const p of spots)if(Math.abs(p.x-o.x)<14&&Math.abs(p.z-o.z)<14&&gap(o,p.x,p.z)<SPOT)wrong.push(`${o.id} ${o.use} at ${o.x},${o.z}: ${p.from} sets something at ${p.x},${p.z}`);
    for(const b of space)if(Math.abs(b.x-o.x)<34&&Math.abs(b.z-o.z)<34&&overlap(o,b))wrong.push(`${o.id} ${o.use} at ${o.x},${o.z}: ${b.what} at ${b.x.toFixed(1)},${b.z.toFixed(1)}`);
  }
  assert.deepEqual(wrong,[]);
});
test('the models are sound, plainer from afar, and people stand beside what is solid',()=>{
  for(const use of Object.keys(openSizes))for(const v of [0,1]){
    const near=placeShape(`open/${use}/${v}`),far=placeShape(`open/${use}/${v}/far`),n=g=>(g.index??g.attributes.position).count/3;
    assert.ok(n(near)<28000&&n(far)<3600&&n(far)<=n(near),use+' '+n(near)+' '+n(far));
    assert.ok(near.attributes.position.array.every(Number.isFinite));
  }
  const by=new Map(all.map(o=>[o.id,o]));
  for(const g of openGroundPosts())for(const m of g.people){
    const o=all.reduce((a,b)=>Math.hypot(b.x-m.x,b.z-m.z)<Math.hypot(a.x-m.x,a.z-m.z)?b:a),c=Math.cos(o.yaw),s=Math.sin(o.yaw),a=m.x-o.x,b=m.z-o.z,u=c*a-s*b,v=s*a+c*b;
    for(const [x,z,w,d] of openSolids[o.use](o.v))assert.ok(Math.abs(u-x)>w+.12||Math.abs(v-z)>d+.12,o.id+' '+o.use+' '+m.act);
  }
  assert.ok(by.size===all.length&&openGroundBeasts().length>150&&openGroundTrees().length>=56&&openGroundWear().length>2000);
});
test('no strip between the houses is a lawn, and the hills keep their grass',()=>{
  let sum=0;for(const o of all)sum+=greenness(o.x,o.z);assert.ok(sum/all.length<.2,'mean green '+sum/all.length);
  assert.ok(greenness(-513,522)>.1);
});
