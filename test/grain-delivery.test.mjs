import './support/old-plan.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {DoubleSide,Mesh,MeshBasicMaterial,Raycaster,Vector3} from 'three';
import {cityLayout} from '../pipeline/residential-paths.mjs';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {baker,seller,radius,distanceToCart,stops} from '../tools/grain-delivery.mjs';
import {evidence,needs,record} from './support/evidence.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const delivery=evidence('grain-delivery-20261218.json'),apron=evidence('service-walks-apron.json');
const [world,rig,...runs]=record(delivery)??[];
const group=name=>runs.filter(t=>t.name===name);

test('using the fitted bakery and seller still leaves the private wing closed',needs(delivery),async()=>{
  await cityLayout(false);
  const p=prepareNeighborhoodPlan(),e=stops(p);
  const {house:h,arch}=p.lots.find(l=>l.id===baker);
  assert.equal(rig.seller,seller);
  for(const [k,v] of Object.entries(e))
    assert.deepEqual(JSON.parse(JSON.stringify(v,(k,n)=>typeof n==='number'?+n.toFixed(4):n)),rig.ends[k]);
  const [b]=p.houseColliders.filter(b=>Math.hypot(b.cx-h.x,b.cz-h.z)<.01);
  assert.ok(b.halfD>3.95&&b.halfW>4.14);
  const mesh=new Mesh(p.archetypes[arch].wall,new MeshBasicMaterial({side:DoubleSide}));
  const hits=new Raycaster(new Vector3(-1.89,1.55,6),new Vector3(0,0,-1)).intersectObject(mesh);
  assert.ok(hits.length>=2);
  assert.ok(Math.abs((hits[0].point.z-hits[1].point.z)*h.scaleZ-e.wingDepth)<1e-5);
  const oven=p.archetypes[arch].oven;
  oven.computeBoundingBox();
  assert.ok(oven.boundingBox.min.z< -2.5&&oven.boundingBox.max.z<-.5);
});

test('loaded clearance is signed and the cart pivot leaves a bounded roadside gap',needs(delivery),()=>{
  const cart={cx:1,cz:2,cosR:0,sinR:1,halfW:.94,halfD:2.45};
  assert.equal(distanceToCart(1,2,cart),-.94);
  assert.ok(Math.abs(distanceToCart(1+2.45+3,2+.94+4,cart)-5)<1e-10);
  const bound=4.55-Math.hypot(cart.halfD+1.15,cart.halfW)-radius;
  assert.ok(bound>.28);
  const full=group('shoulder'),turns=group('bend');
  for(const set of [full,turns]){
    assert.deepEqual(set.map(t=>t.phase),[0,.25,.5,.75,1]);
    for(const t of set){
      assert.equal(t.r,radius);
      assert.ok(t.clean&&t.spawn===0&&t.turn>0&&t.turn<t.ticks&&t.finish<=.1&&!t.air);
      assert.deepEqual(t.contacts,{});
      assert.ok(t.gap>=bound-.001);
    }
  }
  assert.ok(full.every(t=>t.passing.degrees===0));
  assert.ok(turns.every((t,i)=>!i||t.passing.degrees>turns[i-1].passing.degrees));
  const [axis]=group('centre');
  assert.ok(axis.stop&&!axis.clean&&axis.contacts['traffic:ox-cart-0'].hits>0);
  assert.equal(group('customer')[0].clean,false);
  assert.equal(group('customer-left')[0].clean,true);
  assert.equal(group('oven')[0].clean,false);
  assert.equal(group('oven-bend')[0].clean,true);
});

test('delivery trial is bound to the measured inputs and separate from the everyday walker',needs(delivery,apron),()=>{
  assert.deepEqual([world.trunks,world.carts,world.people,world.radius],[8931,6,false,.42]);
  assert.equal(rig.radius,.54);
  assert.equal(rig.rig,createHash('sha256').update(read('tools/grain-delivery.mjs')).digest('hex'));
  const old=record(apron);
  const failure=Object.values(old).flat().find(t=>t?.id===baker&&t.service==='grain'&&t.obstruction);
  assert.ok(failure&&Math.hypot(failure.obstruction.x+636.468,failure.obstruction.z+736.698)<.001);
});
