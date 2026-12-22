import './old-plan.mjs';
import {test} from 'node:test';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import assert from 'node:assert/strict';
import {cityLayout} from '../pipeline/residential-paths.mjs';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {stationSection,crankBounds} from '../tools/crank-station.mjs';

const read=p=>readFileSync(new URL('../'+p,import.meta.url));
const [world,study,...runs]=JSON.parse(read('docs/coordination/evidence/crank-station.json'));

test('windlass and ankle-height curb leave different physical clearances',async()=>{
  await cityLayout(false);
  const layout=prepareNeighborhoodPlan();
  const section=stationSection(layout);
  assert.equal(study.rig,createHash('sha256').update(read('tools/crank-station.mjs')).digest('hex'));
  for(const [key,num] of Object.entries(section))assert.ok(Math.abs(study.section[key]-num)<.0001);
  const h=layout.lots.find(l=>l.id===study.id).house;
  for(const {arrival:p} of runs)if(p){
    const d=crankBounds(h,p.x,p.z);
    assert.ok(Math.abs(d.post+d.edge-section.gap)<1e-5);
    for(const k of ['edge','reach','maxReach','post'])assert.ok(Math.abs(p[k]-d[k])<.0002);
  }
});

test('a controller return beside the crank does not demonstrate full-width floor support',()=>{
  assert.deepEqual([world.people,world.carts,world.trunks],[false,6,8931]);
  const normal=runs.slice(0,3),wide=runs.slice(3);
  assert.ok(normal.every(r=>r.radius===.42&&r.finish<.035&&!r.air&&!Object.keys(r.contacts).length));
  assert.ok(wide.every(r=>r.radius===.52));
  assert.ok(wide[0].stopped&&wide[0].contacts['court:windlass'].hits>0);
  assert.ok(!wide[1].stopped&&wide[1].contacts['court:windlass'].hits>0);
  assert.ok(!wide[2].stopped&&!Object.keys(wide[2].contacts).length);
  assert.ok(runs.every(r=>r.margin<r.radius));
  assert.ok(normal[0].arrival.maxReach<.63&&normal[0].margin>.29);
});
