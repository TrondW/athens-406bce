import './support/old-plan.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {cityLayout} from '../pipeline/residential-paths.mjs';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {supplyPlan,stagingGap,coverStudy} from '../tools/peripatos-supply.mjs';
import {evidence,needs,record} from './support/evidence.mjs';

const read=file=>readFileSync(new URL('../'+file,import.meta.url));
const supply=evidence('peripatos-supply-20261218.json');
const {setup,plan,trials}=record(supply)??{};
const near=(a,b)=>assert.ok(Math.abs(a-b)<.0001,`${a} differs from ${b}`);

test('the archived approach and overhead tests match the selected shop',needs(supply),async()=>{
  await cityLayout(false);
  const live=supplyPlan(prepareNeighborhoodPlan());
  assert.equal(live.board.id,'lot--88-1942');
  assert.equal(live.board.role,'grain');
  assert.equal(live.street.id,'peripatos');
  for(const k of ['x','y','z','rotY'])near(live.board[k],plan.board[k]);
  for(const line of live.lines){
    const saved=plan.lines.find(l=>l.landing===line.landing);
    assert.equal(saved.width,line.width);
    assert.equal(saved.pts.length,line.pts.length);
    line.pts.flat().forEach((x,i)=>near(x,saved.pts.flat()[i]));
  }
  for(const f of plan.figures){
    const [x,z]=live.point(f.uv);
    near(x,f.body.cx);
    near(z,f.body.cz);
    assert.equal(f.hitCount,0);
    assert.ok(f.stagedGap>0&&f.roadGap>0&&f.laneGap>0);
  }
  // Roof and wall rays only. Relief requires the assembled walkable floor.
  const {wallFace,patches}=coverStudy(live,()=>plan.board.y-.75);
  for(const z of wallFace)near(z,5.1);
  for(const patch of patches){
    const saved=plan.cover.patches.find(p=>p.name===patch.name);
    assert.equal(patch.hits,saved.hits);
    near(patch.stairGap,saved.stairGap);
  }
  const {delivery,behind,between,door}=Object.fromEntries(plan.cover.patches.map(p=>[p.name,p]));
  assert.equal(delivery.hits,0);
  assert.ok(delivery.relief>.4);
  assert.equal(behind.hits,35);
  assert.ok(behind.stairGap>between.stairGap&&between.stairGap>0&&door.stairGap<0);
  assert.ok(behind.relief>.04&&behind.laneGap>1);
  assert.equal(trials.length,live.routes.length*3);
  for(const route of live.routes){
    const rows=trials.filter(t=>t.name===route.name);
    assert.deepEqual(rows.map(t=>t.hz).sort(),[30,60,90]);
    for(const row of rows){
      assert.deepEqual(row.fixed,route.fixed);
      assert.equal(row.r,route.r);
      assert.equal(row.path.length,route.path.length);
      row.path.flat().forEach((x,i)=>near(x,route.path.flat()[i]));
    }
  }
});

test('the display has corners, and a second shopper blocks the direct route',()=>{
  near(stagingGap([.37,.1905+.42],.42,[]),0);
  near(stagingGap([.37+.3,.1905+.4],.42,[]),.08);
  near(stagingGap([0,4.26],.54,['second']),0);
  assert.ok(stagingGap([0,4],.54,['second'])<0);
  assert.ok(stagingGap([0,4],.54,['first'])>0);
});

test('three rates retain the queue control, paired waits, cart exposure and clean turns',needs(supply),()=>{
  assert.equal(setup.people,false);
  assert.equal(setup.carts,6);
  assert.equal(plan.rig,createHash('sha256').update(read('tools/peripatos-supply.mjs')).digest('hex'));
  for(const hz of [30,60,90]){
    const at=name=>trials.find(t=>t.hz===hz&&t.name===name);
    const blocked=at('through line'),side=at('beside line');
    assert.deepEqual(blocked.path[0],side.path[0]);
    assert.deepEqual(blocked.path.at(-1),side.path.at(-1));
    assert.deepEqual(blocked.fixed,side.fixed);
    assert.equal(blocked.clean,false);
    assert.equal(blocked.turn,null);
    assert.ok(blocked.contacts['trial:second'].hits>0);
    near(blocked.stop[1],4.26);
    assert.ok(at('relay after').gap>at('relay').gap);
    assert.ok(at('cross').roadGap<0);
    for(const name of ['cross short','lane delivery','beside line'])assert.ok(at(name).roadGap>0);
    for(const row of trials.filter(t=>t.hz===hz&&t!==blocked)){
      assert.ok(row.clean&&row.turn>0&&row.ticks>row.turn&&row.gap>0);
      assert.ok(row.finish<=plan.tolerance);
      assert.equal(row.air,0);
      assert.equal(row.spawn,0);
      assert.deepEqual(row.contacts,{});
      const [u,v]=row.path.at(-1);
      assert.ok(Math.hypot(row.arrival[0]-u,row.arrival[1]-v)<=plan.tolerance);
    }
  }
});
