import test from 'node:test';
import assert from 'node:assert/strict';
import {Box3,Raycaster,Vector3} from 'three';
import {andronPlan, wallLyre, rehearsalMantle} from '../src/streaming/andron.js';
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
  const group=spec=>streamer._ensureCached({spec,floorY:0},true).group;
  const cloth=group(sponsor).getObjectByName('Choragos folded mantle');
  assert.ok(cloth?.receiveShadow&&cloth.castShadow);
  assert.equal(cloth.material.name,'mantleBlue');
  assert.notEqual(cloth.material,mats.tapestryBlueCloth);
  assert.equal(group(nikias).getObjectByName('Choragos folded mantle'),undefined);
  const couch=group(sponsor).children.find(m=>m.material?.name==='saffronCloth');
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0));
  const pos=cloth.geometry.getAttribute('position');
  let min=1,max=0;
  for(let j=0;j<=12;j++)for(let i=3;i<=39;i++){
    ray.ray.origin.fromBufferAttribute(pos,43*j+i).y+=.1;
    const [hit]=ray.intersectObject(couch);
    assert.ok(hit);
    min=Math.min(min,hit.distance-.1);max=Math.max(max,hit.distance-.1);
  }
  // Millimetres of cloth at the contact points. The narrow raised
  // pleats elsewhere must stay within two centimetres of the cushion.
  assert.ok(min>=0&&min<.004&&max>.012&&max<.020,JSON.stringify({min,max}));
  assert.ok(red.includes('andron_courtyard')&&red.includes('tapestryCloth')&&red.includes('halfWovenCloth'));
  assert.ok(blue.includes('choragos')&&blue.includes('tapestryBlueCloth'));
  assert.ok(!blue.includes('tapestryCloth')&&!blue.includes('halfWovenCloth'));
});


test('the folded mantle clears the front rail and its knotted fringe is attached',()=>{
  const {blue,saffron,red,fringe}=rehearsalMantle();
  const pos=blue.getAttribute('position');
  for(const g of [blue,saffron,red]){
    assert.ok(g.getAttribute('normal').array.every(Number.isFinite));
    for(const i of g.index.array){
      assert.ok(Math.abs(pos.getX(i))<.86);
      if(pos.getY(i)<.63)assert.ok(pos.getZ(i)>.456);
    }
  }
  assert.equal(fringe.length,21);
  for(const [j,thread] of fringe.entries()){
    const hem=new Vector3().fromBufferAttribute(pos,pos.count-43+2*j+1);
    const ends=thread.getAttribute('position');
    const box=new Box3().setFromBufferAttribute(ends);
    assert.ok(box.min.y>.17&&box.max.y<.35);
    assert.ok(box.distanceToPoint(hem)<.002);
  }
});
