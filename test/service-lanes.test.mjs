import './support/old-plan.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cityLayout} from '../pipeline/residential-paths.mjs';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {digest,evidence,needs,optional,record} from './support/evidence.mjs';

const binding=evidence('service-atlas-binding.mjs'),lanes=evidence('lanes.json'),returns=evidence('lane-returns.json');
const {candidates,profile}=await optional('tools/service-lanes.mjs',binding);
const register=record(lanes),probe=record(returns);
const clear=t=>!t.stop&&t.finish<=.08&&t.spawn===0&&t.lateral<.08&&!t.air&&!Object.keys(t.contacts).length;

test('the lane sample keeps protected or obstructed references out and fails closed on drift',needs(binding,lanes,returns),()=>{
  assert.equal(digest(lanes),probe.options.lanes);
  const sample=candidates(register);
  assert.deepEqual(sample.map(r=>r.index),probe.results.map(r=>r.index));
  assert.equal(sample.length,39);
  assert.deepEqual(sample.filter(r=>r.length<=5).map(r=>r.index),[9625,799,1458,8122,6978]);
  const stale=structuredClone(register);
  stale.plots.find(p=>p.id===sample[0].lot).fronts.find(f=>f.index===sample[0].index).shared.flags.push('water');
  assert.throws(()=>candidates(stale));
  assert.deepEqual(profile([0,0],[.22,0],x=>x).map(x=>+x.toFixed(3)),[0,.073,.147,.22]);
  assert.throws(()=>profile([0,0],[0,1],()=>NaN));
});

test('a return does not make a crossing acceptable when the walker clips or loses support',needs(returns),()=>{
  const {world,results,totals}=probe;
  assert.deepEqual([world.people,world.carts,world.trunks,world.radius],[false,6,8931,.42]);
  const trials=results.flatMap(row=>{
    assert.deepEqual(row.trials.map(t=>t.side),[0,-.12,.12]);
    for(const t of row.trials){
      assert.equal(t.heights.length,Math.ceil(Math.hypot(row.to[0]-row.from[0],row.to[1]-row.from[1])*10)+1);
      assert.equal(t.stop===null,Number.isFinite(t.finish));
      for(const [a,b] of [[t.a,row.from],[t.b,row.to]]){
        assert.ok(Math.abs(Math.hypot(a[0]-b[0],a[1]-b[1])-Math.abs(t.side))<.0001);
      }
    }
    return row.trials;
  });
  assert.equal(trials.reduce((n,t)=>n+t.ticks,0),totals.tick);
  assert.deepEqual([trials.length,trials.filter(t=>!t.stop).length,trials.filter(clear).length],[117,70,11]);
  assert.deepEqual(results.filter(r=>r.trials.every(clear)).map(r=>r.index),[9625,799,9574]);
});

// Clearance to the rectangles reserved for construction, independent of
// the walker's ability to stand on or pass over the rendered structure.
function gap(row,b){
  const c=Math.cos(b.rotY),s=Math.sin(b.rotY);
  const [x,z]=row.from,[u,v]=row.to;
  const n=Math.ceil(row.length*100);
  let min=Infinity;
  for(let i=0;i<=n;i++){
    const p=x+(u-x)*i/n-b.cx,q=z+(v-z)*i/n-b.cz;
    min=Math.min(min,Math.hypot(Math.max(0,Math.abs(c*p-s*q)-b.halfW),Math.max(0,Math.abs(s*p+c*q)-b.halfD)));
  }
  return min;
}

test('archived shortcuts touched protected space and the basement crossing is still excluded',needs(returns),async()=>{
  const {landings}=await cityLayout();
  const {stairBases,basementSpots}=prepareNeighborhoodPlan();
  // Reconstruct the former reservations from the unchanged wall ends.
  // The archive predates the four shorter flights at these openings.
  function original(index,run){
    const door=landings[index],s=Math.sin(door.rotY),c=Math.cos(door.rotY);
    const base=stairBases.find(b=>Math.hypot(b.cx+b.halfD*s-door.x,b.cz+b.halfD*c-door.z)<.001);
    assert.ok(base);
    const extra=run/2-base.halfD;
    return {...base,cx:base.cx+extra*s,cz:base.cz+extra*c,halfD:run/2};
  }
  for(const row of probe.results.filter(r=>r.trials.every(clear))){
    const {index,from:[x,z],to:[u,v]}=row;
    const door=landings[index];
    if(index===9574){
      assert.ok(Math.hypot(x-door.x,z-door.z)<.001);
      const b=basementSpots.find(b=>Math.hypot(b.x+98.761,b.z-520.408)<.01);
      assert.equal(gap(row,{cx:b.x,cz:b.z,halfW:b.scaleX*.518,halfD:b.scaleZ*.518,rotY:b.rotY}),0);
    }else{
      const stair=original(index,index===799?1.29:1.91);
      assert.ok(Math.hypot(stair.cx+stair.halfD*Math.sin(door.rotY)-x,
        stair.cz+stair.halfD*Math.cos(door.rotY)-z)<.001);
      const forward=(u-x)*Math.sin(door.rotY)+(v-z)*Math.cos(door.rotY);
      assert.ok(forward>0&&forward<.18);
      if(index===799){
        const d=gap(row,original(720,.98));
        assert.ok(d>.405&&d<.42);
      }
    }
  }
});
