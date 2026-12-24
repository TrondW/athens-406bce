import test from 'node:test';
import assert from 'node:assert/strict';
import {catalogue,current,schedule,change,batch} from '../tools/reconstruct.mjs';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {heightAt} from '../src/world/athens_heightfield.js';
import {buildAtticaCoreGeometry} from '../src/world/athens_terrain_mesh.js';
import {terrainSurface} from '../src/world/ground-dressing.js';
import {buildNorthBlock,northBases,northHouses,housePoint} from '../src/city/areopagus-block.js';
import {districtStreets,industrialApproaches,stoaFrame} from '../src/city/district-streets.js';
import {zPoint} from '../src/city/kerameikos-z.js';
import {densifyPolyline} from '../src/city/road-sections.js';
import {ShaderLib} from 'three';

// What a surface reads from each vertex for its colour: `color` where the
// material mixes it in, and whatever its own shader declares.
function toneOf(material){
  const shader={uniforms:{},vertexShader:ShaderLib.physical.vertexShader,fragmentShader:ShaderLib.physical.fragmentShader};
  material.onBeforeCompile(shader);
  const declared=[...shader.vertexShader.matchAll(/attribute\s+\w+\s+([^;]+);/g)].flatMap(m=>m[1].split(',').map(k=>k.trim()));
  return [...(material.vertexColors?['color']:[]),...declared];
}

test('period decisions govern the queue, and every citation and signed-off file resolves',()=>{
  const {finds,sources,tasks}=current();
  assert.ok(finds.length>=296&&sources.length>=80);
  assert.equal(finds.filter(f=>/^roads-f\d{3}$/.test(f.id)).length,97);
  for(const {id,kind,fit} of finds){
    const actual=tasks.filter(t=>t.id===id).map(t=>t.stage);
    assert.deepEqual(actual,fit==='excluded'?[]:fit==='uncertain'?['date']:
      kind==='context'?['locate','plan']:['locate','plan','build','review'],id);
  }
  const parts=catalogue();
  parts[0].finds[0].sources.push('lost-source');
  assert.throws(()=>schedule(parts),/Missing source/);
});

test('journal protects dependencies, assignments and independent review',()=>{
  const {sources,finds}=current();
  const [road,home]=['agora-east-lane','agora-north-ne'].map(id=>({...finds.find(f=>f.id===id)}));
  const parts=[{sources,finds:[road,home]}],work={},links={[home.id]:[road.id]};
  const board=()=>schedule(parts,work,links);
  const status=key=>board().tasks.find(t=>t.key===key).status;
  const write=(verb,key,owner='model')=>change(board(),work,verb,key,owner,'plan.md','local control');
  const done=key=>{write('claim',key);write('done',key)};
  assert.throws(()=>schedule(parts,{}, {...links,[road.id]:[home.id]}),/cycle/);
  done(home.id+'/locate');
  assert.throws(()=>write('claim',home.id+'/plan'),/waiting/);
  write('claim',road.id+'/locate');
  assert.throws(()=>write('done',road.id+'/locate','other'),/owner/);
  write('block',road.id+'/locate');
  assert.equal(status(road.id+'/locate'),'blocked');
  write('release',road.id+'/locate');
  done(road.id+'/locate');done(road.id+'/plan');done(home.id+'/plan');done(home.id+'/build');
  assert.throws(()=>write('claim',home.id+'/review'),/second pair/);
  write('claim',home.id+'/review','reader');write('done',home.id+'/review','reader');
  assert.equal(status(home.id+'/review'),'done');
  assert.throws(()=>schedule(parts,work,links,()=>false),/Missing deliverable/);
  road.location+=' amended';
  assert.equal(status(road.id+'/locate'),'stale');
  assert.equal(status(home.id+'/build'),'waiting');
  done(road.id+'/locate');done(road.id+'/plan');
  assert.equal(status(home.id+'/plan'),'stale');
});

test('north block retains four distinct courts, both lane widths and finished geometry',()=>{
  const bases=northBases(()=>70);
  assert.equal(bases.length,4);
  assert.deepEqual(bases.map(b=>b.halfW*2),[11,11,11,11]);
  assert.equal(2*bases[1].halfD,11.1);
  assert.equal(2*bases[3].halfD,11.9);
  for(const {rect:[x,z,u,v],court:[a,b,d,e]} of northHouses){
    assert.ok(a>x&&d<u&&b>z&&e<v);
  }
  for(const [x,street] of [[0,'areopagus_west'],[22,'areopagus_east']]){
    const [a,b]=housePoint(x,23),[u,v]=districtStreets.find(r=>r.id===street).pts[1];
    assert.ok(Math.abs(Math.hypot(a-u,b-v)-1.5)<1e-5);
  }
  const block=buildNorthBlock(()=>70);
  assert.ok(block.getObjectByName('areopagus-pottery'));
  // Household goods sit in their own group, checked in excavated-homes.test.mjs.
  const own={color:0,wall:0,pbAt:0};
  for(const {geometry:g,material,name} of block.children.filter(o=>o.isMesh)){
    const n=g.attributes.position.count,tone=toneOf(material);
    // Stone, clay and timber are tinted at each vertex. Painted walls (9169a68) and
    // pebble courts (0411877) take their colours from the place on the wall or in
    // the design. No surface of the block may be left without either.
    assert.ok(tone.length,name+' has no colour of its own');
    for(const key of tone){
      // A floor that does not say what it is made of is beaten clay (materials/mortar.js).
      if(key==='coat'&&!g.attributes.coat)continue;
      assert.equal(g.attributes[key]?.count,n,name+' '+key);
      if(key in own)own[key]++;
    }
    for(const attr of Object.values(g.attributes))assert.ok(attr.count===n&&attr.array.every(Number.isFinite),name);
  }
  // Every house has painted walls and a paved court.
  assert.ok(own.color>8&&own.wall===4&&own.pbAt===4,JSON.stringify(own));
});

test('new road centres, industrial threshold approaches and fast-travel pins clear live collision',async()=>{
  const {world}=await prepareWorld();
  const ground=terrainSurface(buildAtticaCoreGeometry().attributes.position,heightAt);
  for(const [i,{id,floorY}] of northBases(heightAt).entries()){
    const [x,z,u,v]=northHouses[i].court;
    for(let a=x;a<=u+.01;a+=.1)for(let b=z;b<=v+.01;b+=.1)
      assert.ok(ground(...housePoint(a,b))<floorY,'ground through court '+id);
  }
  const clear=([x,z],id)=>{
    const y=heightAt(x,z);
    const p=world.resolveCapsule(x,z,y);
    assert.ok(Math.hypot(p.x-x,p.z-z)<.02,id+' at '+[x,z]+' hits '+p.hitTag);
  };
  const surveyed=districtStreets.filter(s=>!s.planned);
  assert.equal(surveyed.length,13);
  for(const {id='approach',pts} of [...surveyed,...industrialApproaches]){
    const path=densifyPolyline(pts,.5);
    for(const point of path)clear(point,id);
    if(id==='approach')continue;
    for(let i=1;i<path.length;i++){
      const [x,z]=path[i-1],[u,v]=path[i],length=Math.hypot(u-x,v-z);
      assert.ok(Math.abs(heightAt(x,z)-heightAt(u,v))<.4*length,'grade '+id);
      // The footpath crosses the rounded bank of the Way, where the drawn
      // triangles cut the curve by a few millimetres more.
      assert.ok(Math.abs(ground(x,z)-heightAt(x,z))<(id==='areopagus_pass'?.07:.06),'terrain at '+[x,z]+' on '+id);
    }
  }
  for(const point of [stoaFrame(2.5,23),zPoint(5.72,2.5),[-477,-211]])clear(point,'map pin');
});

test('parallel jobs avoid occupied areas and do not send a build back to its author',()=>{
  const board=schedule(catalogue()),owners=['a','b','c','d','e','f'],work={};
  const jobs=batch(board,owners);
  assert.equal(new Set(jobs.map(j=>j.area)).size,owners.length);
  assert.throws(()=>batch(board,['same','same']),/distinct/);
  for(const job of jobs)change(board,work,'claim',job.key,job.owner);
  const other=batch(schedule(catalogue(),work),owners);
  assert.ok(other.length&&other.every(j=>!jobs.some(t=>t.area===j.area)));
  const {finds,sources}=board;
  const parts=[{sources,finds:finds.filter(f=>f.id==='east-z2')}];
  const entry={};
  for(const stage of ['locate','plan','build']){
    const key='east-z2/'+stage;
    change(schedule(parts,entry),entry,'claim',key,'author');
    change(schedule(parts,entry),entry,'done',key,'author','file','notes');
  }
  assert.deepEqual(batch(schedule(parts,entry),['author']),[]);
  assert.equal(batch(schedule(parts,entry),['reviewer'])[0].key,'east-z2/review');
});
