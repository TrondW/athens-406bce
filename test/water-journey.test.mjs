import './support/old-plan.mjs';
import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {cityLayout} from '../pipeline/residential-paths.mjs';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {courtStudy} from '../tools/water-journey.mjs';
import {servicePath} from '../tools/household-routes.mjs';
import {evidence,needs,record} from './support/evidence.mjs';

test('measure the actual vessel, suspended line, well and private washing station separately',async()=>{
  await cityLayout(false);
  const layout=prepareNeighborhoodPlan();
  const w=courtStudy(layout);
  assert.ok(w.n>300&&Math.abs(w.height-.368)<.001);
  assert.ok(w.radius>.19&&w.radius<.21);
  assert.ok(w.minimumMargin>.15&&w.overhead>.19);
  assert.ok(w.water>w.floor&&w.water<w.lip&&w.lip<w.axle);
  assert.ok(Number.isFinite(w.closedDepth));
  const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
  const {parcels,network}=JSON.parse(read('../docs/Reconstruction.html').split('id="data">')[1].split('</script>')[0]).scene.life;
  const i=parcels.findIndex(p=>p[0]===w.washId),j=parcels.findIndex(p=>p[0]===w.wellId);
  assert.equal(parcels[i][8],'wash');
  assert.equal(parcels[i][14][0][0],j);
  assert.equal(parcels[j][2],'well');
  assert.deepEqual(servicePath(network,i,0).at(-1),[231.75,167.75]);
});

const journey=evidence('water-journey.json');
test('the water approach archive distinguishes loaded clearance from drawing or entering a house',needs(journey),()=>{
  const rows=record(journey);
  const [world,{study,wide,customers}]=rows;
  assert.equal(world.people,false);
  assert.equal(world.carts,6);
  assert.ok(wide>=.31+study.radius);
  assert.equal(customers,78);
  assert.ok(study.closedDepth>4&&study.depth<study.height);
  const trips=rows.slice(2,-1);
  assert.equal(trips.length,16);
  assert.equal(new Set(trips.map(t=>t.id)).size,8);
  for(const row of trips){
    assert.deepEqual(trips.filter(t=>t.id===row.id).map(t=>t.radius),[.42,.52]);
    assert.ok(row.turn>0&&row.turn<row.ticks&&row.finish<=.08&&row.spawn===0);
    assert.equal(row.stopped,null);
    assert.equal(row.air,0);
    assert.deepEqual(row.contacts,{});
  }
  assert.equal(trips.reduce((a,t)=>a+t.ticks,0),rows.at(-1).tick);
});
