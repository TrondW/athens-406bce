// Every farmhouse outside the wall has land of its own: a trodden yard, a way to
// a road, and room for what stands there (B228: they stood on bare meadow).
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {whole} from '../src/core/in-steps.js';
import {buildCity} from './support/city-rig.mjs';
const {world,soil}=await buildCity({trees:true});
const {buildAthensNeighborhoods}=await import('../src/city/athens_neighborhoods.js'),{ANCIENT_ROADS,ANCIENT_STREAMS,isInsideThemistocleanWall,queryNearestRoad,distToPolylineWithTangent}=await import('../src/city/athens_master_plan.js');
const {farms,farmTracks,roadsOn,farmPoint,farmSward,farmTrees,HOUSE,isTree,onFarmTrack}=await import('../src/world/farmstead-plan.js');
const {farmPosts,farmBeasts}=await import('../src/living/farm-folk.js'),{work}=await import('../src/living/folk-clips.js'),{props}=await import('../src/living/folk-props.js');
const {growFarmsteads}=await import('../src/world/farmsteads.js'),{atticaGround}=await import('../src/world/attica-ground.js'),ground=(x,z)=>atticaGround(x,z,soil);

test('the baked farms are those that the city builds',()=>{
  const now=buildAthensNeighborhoods({layoutOnly:true}).farms;assert.equal(now.length,farms.length,'run node tools/farmsteads.mjs');
  now.forEach((f,i)=>{assert.equal(f.id,farms[i].id);assert.ok(Math.hypot(f.x-farms[i].x,f.z-farms[i].z)<.05,f.id+' has moved: run node tools/farmsteads.mjs')});
});
test('from every gate outside the wall one comes to a road',()=>{
  const reached=new Set();let more=true;
  const end=t=>queryNearestRoad(...t.pts.at(-1)).clearance<1.5;
  farmTracks.forEach((t,i)=>end(t)&&reached.add(i));
  while(more){more=false;farmTracks.forEach((t,i)=>{if(reached.has(i))return;const [x,z]=t.pts.at(-1);
    if([...reached].some(j=>distToPolylineWithTangent(x,z,farmTracks[j].pts).dist<.5)){reached.add(i);more=true}})}
  assert.equal(reached.size,farmTracks.length,'a track ends in the fields');
  const without=farms.filter(f=>{const [x,z]=farmPoint(f,HOUSE.doorX*f.sx,HOUSE.front*f.sz+.8);return !onFarmTrack(x,z,1)&&!isInsideThemistocleanWall(f.x,f.z)});
  assert.ok(without.length<=2,without.map(f=>f.id).join(' '));
});
test('no track runs through a house, a wall or a river',()=>{
  const bad=[];
  for(const t of farmTracks)for(let i=1;i<t.pts.length;i++){const [a,b]=t.pts[i-1],[c,d]=t.pts[i],n=Math.ceil(Math.hypot(c-a,d-b));
    for(let k=0;k<n;k++){const x=a+(c-a)*k/n,z=b+(d-b)*k/n,r=world.resolveCapsule(x,z,ground(x,z)+.05,.35,1.6);if(r.hitCount&&!/gate|farmyard/.test(r.hitTag??''))bad.push(`${r.hitTag} ${x.toFixed(0)},${z.toFixed(0)}`);
      for(const [name,s] of Object.entries(ANCIENT_STREAMS))if(distToPolylineWithTangent(x,z,s.pts).dist<s.width/2+1)bad.push(name+' '+x.toFixed(0)+','+z.toFixed(0))}}
  assert.deepEqual([...new Set(bad)].slice(0,12),[]);
});
test('lived-in farms are worked and the yard is bare; deserted ones are not',()=>{
  const lived=farms.filter(f=>!f.waste&&!isInsideThemistocleanWall(f.x,f.z)),have=use=>lived.filter(f=>f.parts.some(p=>p.use===use)).length/lived.length;
  for(const use of ['garden','pen','wood','dump','olive'])assert.ok(have(use)>.75,use+' '+have(use));
  for(const f of lived){const [x,z]=farmPoint(f,3*f.sx,8.5*f.sz);assert.ok(farmSward(x,z)<.1,f.id)}
  assert.ok(farms.some(f=>f.waste));for(const f of farms.filter(f=>f.waste))assert.ok(!f.parts.some(p=>['garden','pen','vines','floor'].includes(p.use)));
  assert.ok(farmTrees().every(t=>['olive','fig','pear','almond'].includes(t.kind)));
  for(const f of farms)for(const p of f.parts)assert.equal(isTree(p)&&onFarmTrack(p.x,p.z,.6),false,'a tree on a track');
});
test('the parts stand, and people and beasts have room among them',()=>{
  whole(()=>growFarmsteads({engine:{addWorld(){}},ground,collisionWorld:world}));
  const bad=[];
  for(const m of farmPosts(ground).flatMap(g=>g.people)){assert.ok(work[m.act],m.act);for(const t of m.things)assert.ok(props[t],t);const r=world.resolveCapsule(m.x,m.z,ground(m.x,m.z),.24,1.6);if(r.hitCount)bad.push(m.act+' '+r.hitTag+' '+m.x.toFixed(1)+','+m.z.toFixed(1))}
  for(const [id,x,z] of farmBeasts()){const r=world.resolveCapsule(x,z,ground(x,z),.25,.6);if(r.hitCount)bad.push(id+' '+r.hitTag+' '+x.toFixed(1)+','+z.toFixed(1))}
  assert.deepEqual(bad.slice(0,20),[]);
});

test('no road out of a gate ends in a meadow: a narrowing track takes it out of sight',()=>{
  const inland=r=>!r.interurban&&r.id!=='itonian_road'&&Math.max(...r.pts.at(-1).map(Math.abs))<1400&&!isInsideThemistocleanWall(...r.pts.at(-1));
  for(const r of ANCIENT_ROADS.filter(inland)){
    const end=r.pts.at(-1);if(ANCIENT_ROADS.some(o=>o!==r&&distToPolylineWithTangent(...end,o.pts,false).dist<o.width))continue;
    const on=roadsOn.find(o=>o.id===r.id);assert.ok(on,r.id+' stops in the open');
    assert.ok(distToPolylineWithTangent(...on.pts.at(-1),r.pts,false).dist<.5,r.id);
    assert.ok(Math.hypot(on.pts[0][0]-end[0],on.pts[0][1]-end[1])>200,r.id);
  }
});
test('the land near the wall has its people: pickers, plough teams, water, and travellers on the tracks (B228)',()=>{
  const all=farmPosts(ground),men=all.flatMap(g=>g.people),bad=[],count=f=>men.filter(f).length;
  assert.ok(count(m=>m.act==='pick')>=20);assert.ok(count(m=>m.herd?.[0]==='ox')>=4);assert.ok(count(m=>m.act==='draw')>=4);assert.equal(count(m=>m.mount),3);
  for(const m of men)for(const s of m.round??[]){
    assert.ok(work[s.act]||s.act==='ride'||s.act==='standStaff',s.act);for(const t of [...s.things,...(s.take??[])])assert.ok(props[t],t);
    for(const [x,z] of [[s.x,s.z],...(s.via??[])]){const r=world.resolveCapsule(x,z,ground(x,z),.3,1.6);if(r.hitCount)bad.push(`${s.act} ${r.hitTag} ${x.toFixed(1)},${z.toFixed(1)}`);assert.ok(Math.abs(ground(x+.5,z)-ground(x-.5,z))<.6)}
  }
  assert.deepEqual(bad.slice(0,20),[]);
});

test('no farm lies on the plots inside the wall or on the paths of the Olympieion',async()=>{
  const {inInnerField}=await import('../src/world/inner-fields-plan.js'),{inYard,onYardPath}=await import('../src/world/olympieion-yard-plan.js');
  const {farms,farmTracks}=await import('../src/world/farmstead-plan.js');
  const taken=(x,z)=>inInnerField(x,z,.5)||inYard(x,z,.5)||onYardPath(x,z,.5),bad=[];
  for(const f of farms)for(const p of f.parts){const c=Math.cos(p.yaw),s=Math.sin(p.yaw);
    for(const u of [-1,-.5,0,.5,1])for(const v of [-1,-.5,0,.5,1])if(taken(p.x+c*u*p.w+s*v*p.d,p.z-s*u*p.w+c*v*p.d))bad.push(p.use+' '+f.id)}
  for(const {pts} of farmTracks)for(const [x,z] of pts)if(taken(x,z))bad.push('track '+[x,z]);
  assert.deepEqual([...new Set(bad)],[]);
});

test('farms give way to the story, its errands and races, the precincts and every road',async()=>{
  const {storyGround:now,written}=await import('../tools/story-ground.mjs'),{storyGround}=await import('../src/data/story-ground.js');
  assert.equal(readFileSync(new URL('../src/data/story-ground.js',import.meta.url),'utf8'),written(await now()),'the story has moved: node tools/story-ground.mjs, then tools/farmsteads.mjs');
  // The horseman Kephisias and the turning post of the race, both once inside a farmyard.
  for(const [x,z] of [[625,545],[690,470]])assert.ok(storyGround.some(p=>p[0]===x&&p[1]===z));
  const {farmGroundTaken}=await import('../src/city/farm-ground.js'),{farms,farmTracks}=await import('../src/world/farmstead-plan.js'),bad=[];
  for(const f of farms){
    const t=farmGroundTaken(f.x,f.z);if(t)bad.push(f.id+' on '+t);
    for(const p of f.parts){const t=farmGroundTaken(p.x,p.z,Math.min(p.w,p.d));if(t)bad.push(p.use+' of '+f.id+' on '+t)}
  }
  assert.ok(farmTracks.length>100);assert.deepEqual(bad,[]);
});

test('a horseman on a country road rides: he never waits in the middle of it (B282)',()=>{
  const riders=farmPosts(ground).flatMap(g=>g.people).filter(m=>m.mount);
  assert.equal(riders.length,3);for(const m of riders)for(const s of m.round)assert.ok(s.wait[1]<1&&s.via.length>5);
});
