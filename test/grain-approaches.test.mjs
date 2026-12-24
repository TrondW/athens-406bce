import test from 'node:test';
import assert from 'node:assert/strict';
import {evidence,needs,optional,record} from './support/evidence.mjs';

const stops=evidence('provision-night-stops-20261219.json'),map=evidence('provision-night-map-20261219.json');
// The approach tool loads the door register, which takes this module from the evidence.
const binding=evidence('service-atlas-binding.mjs');
const {approachChoices,floorSegment,localFrame}=await optional('tools/grain-approaches.mjs',binding);
const {env,services=[]}=record(stops)??{};
const rows=services.flatMap(s=>s.rows);
const sum=rs=>rs.reduce((s,r)=>s+r.choices,0);

test('rotated display frame preserves distances and the exact original customer point',needs(binding),()=>{
  const board={x:-1,z:1.2,rotY:.71},foot={x:-2.5,z:1,rotY:.71};
  const {point,local}=localFrame(board),coords=local(point(3.2,-1.8));
  assert.ok(Math.hypot(coords[0]-3.2,coords[1]+1.8)<1e-12);
  const options=approachChoices({board,foot,start:[0,1]},()=>true);
  assert.ok(options.length>0);
  for(const [i,p] of options.entries()){
    assert.deepEqual(p.points.at(-1),point(0,.87));
    assert.ok(!i||options[i-1].metres<=p.metres);
  }
  assert.deepEqual(approachChoices({board,foot,start:[0,1]},()=>false),[]);
});
test('both ends, hidden steps, bad elevations and thin obstacles are tested before the controller',needs(binding),()=>{
  const ends=[[0,0],[1,0]];
  for(const pair of [ends,ends.toReversed()]){
    assert.ok(floorSegment(x=>x*.08,()=>false)(...pair));
    assert.ok(!floorSegment(x=>x>.45?.21:0,()=>false)(...pair));
    assert.ok(!floorSegment(x=>x===0?NaN:0,()=>false)(...pair));
    for(const fail of [x=>x===0,x=>x>.32&&x<.4,x=>x===1])
      assert.ok(!floorSegment(()=>0,fail)(...pair));
  }
});
test('113 distinct approaches account for every off-plot grain, bread and produce assignment',needs(stops,map),()=>{
  const data=record(map);
  assert.equal(env.routeHash,data.sources['src/city/residential-paths.js']);
  assert.equal(env.atlasHash,data.sources['docs/Reconstruction.html']);
  assert.equal(env.carts,6);
  assert.equal(env.people,false);
  assert.deepEqual(services.map(s=>s.k),[2,5,6]);
  for(const {k,rows} of services){
    assert.equal(new Set(rows.map(r=>r.id+'/'+r.start)).size,rows.length);
    assert.equal(sum(rows),data.totals[k].away);
    assert.equal(new Set(rows.map(r=>r.id)).size,data.totals[k].providers);
  }
  assert.equal(rows.length,113);
  assert.equal(rows.filter(r=>r.landing===null&&r.display).length,3);
});
test('original failures remain inspectable, accepted bends keep their customer endpoints',needs(stops),()=>{
  const failed=rows.filter(r=>r.original.some(s=>!s.clean));
  assert.equal(failed.length,48);
  assert.equal(sum(failed),5664);
  assert.deepEqual(failed.filter(r=>!r.alternative).map(t=>t.landing),[1132,4948]);
  const fixed=failed.filter(r=>r.alternative);
  assert.equal(sum(fixed),5533);
  for(const row of rows){
    for(const group of [row.original,...(row.alternative?[row.alternative.runs]:[])]){
      assert.deepEqual(group.map(r=>r.hz),[30,60,90,30,60,90]);
      assert.deepEqual(group.map(r=>r.reverse),[false,false,false,true,true,true]);
      for(const t of group.filter(t=>t.clean)){
        assert.ok(t.turn>0&&!t.spawn&&!t.remaining&&!t.air&&t.finish<=.04&&t.jump<=.2);
        assert.deepEqual(t.contacts,{});
      }
    }
    if(!row.alternative)continue;
    const {points,goal,runs}=row.alternative;
    assert.deepEqual(points[0],row.start);
    assert.ok(runs.every(t=>t.clean));
    if(row.display){
      assert.equal(goal,'display');
      assert.deepEqual(points.at(-1),row.goal);
    }else{
      assert.equal(goal,'exterior');
      assert.notDeepEqual(points.at(-1),row.goal);
    }
  }
});
