import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Mesh,Raycaster,Vector3} from 'three';
import {gatewayPlan,gatewayCrosswall,nikeRail} from '../src/arch/propylaea.js';
import {MONUMENTS_406BCE} from '../src/data/monuments_406bce.js';
import {bearingToRotY} from '../src/geo/enu.js';
import {AthensCollisionWorld} from '../src/core/collision_world.js';

const p=gatewayPlan();
test('the gateway has a higher central opening and three Ionic pairs in the deeper western hall',()=>{
  assert.equal(p.openings.length,5);
  assert.equal(p.facades.length,6);
  assert.equal(p.ionic.length,3);
  assert.ok(p.z<0&&p.ionic.every(z=>z>p.z+p.depth/2+1&&z<8));
  const wall=new Mesh(gatewayCrosswall(p));
  const blocked=(x,y)=>new Raycaster(new Vector3(x,y,0),new Vector3(0,0,-1),0,6).intersectObject(wall).length>0;
  for(const {x,w,h} of p.openings){
    assert.equal(blocked(x,1.68),false);
    assert.equal(blocked(x,h-.1),false);
    assert.equal(blocked(x,h+.1),true);
    for(const s of [-1,1]){
      assert.equal(blocked(x+s*(w/2-.05),1.68),false);
      assert.equal(blocked(x+s*(w/2+.05),1.68),true);
    }
  }
  for(const {x,h,w} of p.openings)if(x!==0){
    assert.ok(h<p.openings[2].h&&w<p.openings[2].w);
  }
});

test('the five door axes are walkable across both porticoes and each pier blocks passage',()=>{
  const world=new AthensCollisionWorld();
  world.populateMonumentsAndProps();
  const spec=MONUMENTS_406BCE.propylaea,a=bearingToRotY(spec.bearingDeg);
  const cs=[...new Set([...world.grid.values()].flat())].filter(c=>c.tag==='monument:propylaea-pier');
  assert.equal(cs.length,6);
  const contact=(x,z)=>world.resolveCapsule(spec.enu[0]+Math.cos(a)*x+Math.sin(a)*z,
    spec.enu[1]-Math.sin(a)*x+Math.cos(a)*z,cs[0].minY+3).hitTag;
  for(const {x} of p.openings){
    for(let z=-9.5;z<=9.5;z+=.1)assert.equal(contact(x,z),null,'axis '+[x,z]);
  }
  for(const {x} of p.piers)assert.equal(contact(x,p.z),'monument:propylaea-pier');
  for(const z of p.ionic)for(const x of [-2.4,2.4])assert.equal(contact(x,z),'monument:propylaea-column');
});

test('the Nike parapet rail seats on three slab runs and leaves the stair side open',()=>{
  const rail=new Mesh(nikeRail()),bounds=rail.geometry.boundingBox;
  assert.ok(Math.abs(bounds.min.y-.325)<1e-5);
  const down=(x,z)=>new Raycaster(new Vector3(x,1,z),new Vector3(0,-1,0));
  for(const side of [-1,1])assert.ok(down(side*5.6,0).intersectObject(rail).length);
  assert.ok(down(0,-6.5).intersectObject(rail).length);
  assert.equal(down(0,6.5).intersectObject(rail).length,0);
});
