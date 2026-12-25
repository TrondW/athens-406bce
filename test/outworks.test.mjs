import {test,before} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {loadAthensTerrain,heightAt} from '../src/world/athens_heightfield.js';
import {ANCIENT_ROADS,HISTORIC_GATES,THEMISTOCLEAN_WALL_RING,distToPolylineWithTangent,gateClosure,gateOutward,isInsideThemistocleanWall,roadTrace,roadWidthAt} from '../src/city/athens_master_plan.js';
import {corners,overlap} from '../src/city/city-plan.js';
import {gateLife,outworkClearance,outworksPlan} from '../src/city/outworks.js';
import {outworkModel} from '../src/world/outworks-kit.js';
import {roadGateStyles} from '../src/city/road-gates.js';

let plan;
before(async()=>{
  const {fetch}=globalThis;
  try{globalThis.fetch=async url=>new Response(readFileSync(new URL('..'+url,import.meta.url)));await loadAthensTerrain()}finally{globalThis.fetch=fetch}
  plan=outworksPlan(outworkClearance(null,heightAt));
});

test('every gate has a style, a watch, a notice and someone selling',()=>{
  for(const g of HISTORIC_GATES){
    assert.ok(gateLife[g.id]);assert.equal(!!roadGateStyles[g.id],!gateClosure(g));
    const own=plan.filter(o=>o.gate===g.id);
    for(const kind of ['guard','notice','stall:'])assert.ok(own.some(o=>o.kind.startsWith(kind)),g.id+' '+kind);
  }
  const looks=Object.values(roadGateStyles).map(s=>JSON.stringify(s));
  assert.equal(new Set(looks).size,11);
});

test('nothing stands in a road, a gate passage, the wall or another thing',()=>{
  for(const o of plan)for(const [x,z] of [...corners(o),[o.x,o.z]]){
    for(const r of ANCIENT_ROADS)assert.ok(distToPolylineWithTangent(x,z,roadTrace(r)).dist>roadWidthAt(r,x,z)/2+.3,o.kind+' in '+r.id);
    assert.ok(distToPolylineWithTangent(x,z,THEMISTOCLEAN_WALL_RING,true).dist>3,o.kind+' in the wall');
    for(const g of HISTORIC_GATES){
      const [gx,gz]=THEMISTOCLEAN_WALL_RING[g.idx],[a,b]=gateOutward(g.id),dx=x-gx,dz=z-gz;
      assert.ok(Math.abs(dx*a+dz*b)>9||Math.abs(dx*b-dz*a)>g.width/2,o.kind+' in the '+g.id+' gate');
    }
  }
  for(const [i,a] of plan.entries())for(const b of plan.slice(i+1))
    if(Math.hypot(a.x-b.x,a.z-b.z)<14)assert.ok(!overlap(a,b),a.kind+' in '+b.kind);
});

test('the models are finite, light and stand on the ground',()=>{
  for(const key of new Set(plan.map(o=>o.kind+'/'+o.seed))){
    const [kind,seed]=key.split('/'),g=outworkModel(kind,+seed);g.computeBoundingBox();
    assert.ok(Number.isFinite(g.boundingBox.max.length()),key);
    assert.ok(g.boundingBox.min.y<.05&&g.boundingBox.max.y<3.4,key);
    assert.ok(g.attributes.position.count/3<45000,key+' '+g.attributes.position.count/3);
  }
});

test('every ware of the hawkers outside the gates can be made',()=>{
  const wares=new Set(Object.values(gateLife).flatMap(l=>l.stalls??[]));
  assert.ok(wares.has('lamps'));
  for(const ware of wares)assert.ok(outworkModel('stall:'+ware,1).attributes.position.count>300,ware);
});

test('graves lie outside the city wall',()=>{
  const graves=plan.filter(o=>o.kind==='tombs'||o.kind==='mound');
  assert.ok(graves.length>20,graves.length);
  for(const o of graves)for(const [x,z] of corners(o))assert.ok(!isInsideThemistocleanWall(x,z),`${o.kind} of the ${o.gate} gate at ${o.x.toFixed(0)},${o.z.toFixed(0)}`);
});
