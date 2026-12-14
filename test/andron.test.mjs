import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3} from 'three';
import {andronPlan, wallLyre} from '../src/streaming/andron.js';
import {HERO_ENTERABLE_BUILDINGS} from '../src/streaming/interior_streamer.js';

const courts=HERO_ENTERABLE_BUILDINGS.filter(s=>s.archetype==='andron_courtyard');
const sponsor=courts.find(s=>s.id==='choragos-house-south');
const nikias=courts.find(s=>s.id==='house-of-nikias');
test('the two courtyards use different wall treatments and keep lamp feet clear of the pillars and tables',()=>{
  const a=andronPlan(sponsor.id),b=andronPlan(nikias.id);
  assert.ok(a.rehearsal&&!b.rehearsal);
  assert.notEqual(a.wall,b.wall);
  assert.equal(a.hangings.length,2);
  assert.equal(b.hangings.length,1);
  for(const spec of [sponsor,nikias]){
    const plan=andronPlan(spec.id);
    const hd=spec.d/2-.46;
    const xgap=Math.abs(plan.lampX)-spec.w*.225;
    const zgap=plan.lampDepth-hd+spec.d*.21;
    assert.ok(Math.hypot(xgap,zgap)>.61);
    assert.ok(Math.abs(plan.tableX-plan.lampX)>.94);
    assert.ok(Math.abs(plan.couchX-plan.lampX)>1.39);
    for(const [x,width,height] of plan.hangings) {
      assert.ok(Math.abs(x)+width/2+.12<spec.w*.165-.15);
      assert.ok(3.48-height>1.25);
    }
  }
});

test('the seven strings meet the yoke and bridge, inside the opening between the blue hangings',()=>{
  const wallZ=-sponsor.d/2+.46+.05;
  const {strings,wood,bronze}=wallLyre(wallZ);
  const bounds=new Box3();
  let triangles=0;
  for(const g of [...wood,...bronze,...strings]){
    assert.ok(g.attributes.position.array.every(Number.isFinite));
    g.computeBoundingBox();
    bounds.union(g.boundingBox);
    triangles+=g.index.count/3;
  }
  const [x,width]=andronPlan(sponsor.id).hangings[1];
  assert.ok(bounds.min.z>=wallZ-.004&&bounds.max.z<=wallZ+.24);
  assert.ok(Math.max(-bounds.min.x,bounds.max.x)<x-width/2);
  assert.ok(triangles<4200);
  assert.equal(strings.length,7);
  for(const string of strings){
    const {min,max}=string.boundingBox;
    assert.ok(Math.abs(min.y-2.089)<.001&&Math.abs(max.y-2.925)<.001);
    assert.ok(Math.abs(min.z-wallZ-.183)<.003&&Math.abs(max.z-wallZ-.232)<.003);
  }
});

test('streaming the two unfurnished shells selects distinct wall and cloth batches',async t=>{
  const {AthensInteriorStreamer}=await import('../src/streaming/interior_streamer.js');
  const {Group,MeshBasicMaterial}=await import('three');
  // Run the procedural furniture path without requesting external GLBs.
  t.mock.method(globalThis,'fetch',async()=>new Response('{}'));
  const mats=new Proxy({}, {get(cache,key){
    return cache[key]??=key.startsWith('get')?
      name=>new MeshBasicMaterial({name:String(name)}):new MeshBasicMaterial({name:key});
  }});
  const streamer=Object.assign(Object.create(AthensInteriorStreamer.prototype),
    {cache:new Map(),maxCached:8,mats,people:false,root:new Group()});
  const materials=spec=>streamer._ensureCached({spec,floorY:0},true).group.children.map(m=>m.material?.name);
  const red=materials(nikias),blue=materials(sponsor);
  assert.ok(red.includes('andron_courtyard')&&red.includes('tapestryCloth')&&red.includes('halfWovenCloth'));
  assert.ok(blue.includes('choragos')&&blue.includes('tapestryBlueCloth'));
  assert.ok(!blue.includes('tapestryCloth')&&!blue.includes('halfWovenCloth'));
});
