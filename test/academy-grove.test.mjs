import test from 'node:test';
import assert from 'node:assert/strict';
import {touchesBurialPlot} from '../src/city/kerameikos-plots.js';
import {academyTrees,academyRunnel,runnel,tombPlanes} from '../src/world/academy-grove.js';
import {distToPolylineWithTangent,queryNearestRoad} from '../src/city/athens_master_plan.js';

test('the Academy is a grove, clear of its road and its runnel',()=>{
  const standing=[{x:-1610,z:-2100},{x:-1640,z:-2160}],trees=academyTrees(standing);
  assert.ok(trees.length>120,`${trees.length} trees`);
  assert.deepEqual(trees,academyTrees(standing));
  const all=[...standing,...trees];
  trees.forEach((t,i)=>{
    assert.ok(queryNearestRoad(t.x,t.z).clearance>2.5);
    assert.ok(distToPolylineWithTangent(t.x,t.z,runnel).dist>2.1);
    all.forEach((u,j)=>{if(j!==i+2)assert.ok(Math.hypot(t.x-u.x,t.z-u.z)>3.4)});
  });
});

test('planes on the tomb road leave graves and road free',()=>{
  const trees=tombPlanes();
  assert.ok(trees.length>=8,`${trees.length}`);
  for(const t of trees)assert.ok(queryNearestRoad(t.x,t.z).clearance>=2.6&&!touchesBurialPlot(t.x,t.z,1.4));
});

test('the runnel lies in its kerbs and off the road',()=>{
  for(const [x,z] of runnel)assert.ok(queryNearestRoad(x,z).clearance>2);
  const ground=(x,z)=>40+.002*x-.004*z,group=academyRunnel(ground);
  const water=group.getObjectByName('academy-runnel:water').geometry.attributes.position;
  const kerbs=group.getObjectByName('academy-runnel:kerbs').geometry;kerbs.computeBoundingBox();
  for(let i=0;i<water.count;i++){
    const lift=water.getY(i)-ground(water.getX(i),water.getZ(i));
    assert.ok(lift>0&&lift<.08);
  }
  const k=kerbs.attributes.position;let top=0;
  for(let i=0;i<k.count;i++)top=Math.max(top,k.getY(i)-ground(k.getX(i),k.getZ(i)));
  assert.ok(top>.06&&top<.2,`kerb ${top}`);
});
