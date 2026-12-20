import test from 'node:test';
import assert from 'node:assert/strict';
import {surveyRoad} from '../tools/street-grid.mjs';

const road={id:'alley',width:4,pts:[[0,0],[30,0]]};

test('a clear route checks every link and reports landing height change separately from grade',()=>{
  const result=surveyRoad(road,(x,z)=>x*.12);
  const c=result.continuity;
  assert.equal(c.connected,true);
  assert.equal(c.edges,result.samples-1);
  assert.equal(c.detours.length,0);
  assert.equal(c.probes,c.edges);
  assert.ok(c.maxEdge<=.24+1e-9);
  assert.ok(Math.abs(c.maxStep-.24*.12)<1e-9);
  assert.ok(Math.abs(c.maxGrade-.12)<1e-9);
  assert.ok(Math.abs(c.length-30)<1e-9);
});

test('a detour links both sides of a stall while retaining the original blocked measurements',()=>{
  const probe=(x,z)=>x>11&&x<14&&Math.abs(z)<2.35?null:.1*x;
  const r=surveyRoad(road,probe);
  assert.ok(r.closed>0);
  assert.equal(r.spans.length,1);
  const c=r.continuity;
  assert.equal(c.connected,true);
  assert.equal(c.detours.length,1);
  assert.ok(c.length>30&&c.maxEdge<=.24+1e-9);
  const {points,from,to}=c.detours[0];
  assert.ok(Math.abs(points[0][0]-from)<1e-9);
  assert.ok(Math.abs(points.at(-1)[0]-to)<1e-9);
  for(const [i,[x,z,y]] of points.entries()){
    assert.equal(probe(x,z),y);
    assert.ok(Math.abs(z)<=6);
    if(i){
      const [a,b]=points[i-1];
      assert.ok(Math.hypot(x-a,z-b)<=.24+1e-9);
      assert.notEqual(probe((x+a)/2,(z+b)/2),null);
    }
  }
});

test('switching sides of a wall cannot certify a passage even with zero closed sections',()=>{
  const r=surveyRoad(road,(x,z)=>(x<15?z<.15:z>-.15)?null:0);
  assert.equal(r.closed,0);
  assert.ok(r.breaks.length>0);
  assert.equal(r.continuity.connected,false);
  assert.equal(r.continuity.failures.length,1);
  assert.equal(r.continuity.detours.length,0);
});

test('a route cannot go around a wall past the six metre limit or through a one-way cliff',()=>{
  const wall=surveyRoad(road,(x,z)=>x>12&&x<14&&Math.abs(z)<=6?null:0);
  assert.equal(wall.continuity.connected,false);
  const cliff=surveyRoad(road,x=>x>15?0:1.2);
  assert.equal(cliff.steps.length,1);
  assert.equal(cliff.continuity.connected,false);
  // The standing footprint can clear at both heights, but the return
  // sweep still has to pass the same check on the way back.
  const oneWay=surveyRoad(road,()=>0,.42,(a,b)=>!(a.x>=15&&b.x<15));
  assert.equal(oneWay.continuity.connected,false);
});

test('a narrow point at a link midpoint, a clipped interval and a blocked endpoint are caught',()=>{
  const mid=surveyRoad(road,x=>Math.abs(x-12.12)<.025?null:0);
  assert.equal(mid.closed,0);
  assert.equal(mid.continuity.connected,false);
  assert.equal(mid.continuity.failures.length,1);
  const clipped=surveyRoad({...road,pts:[[0,0],[3801,0],[0,1]]},()=>0);
  assert.equal(clipped.continuity.connected,false);
  const end=surveyRoad(road,x=>x>29?null:0);
  assert.equal(end.continuity.connected,false);
  const empty=surveyRoad(road,()=>null);
  assert.equal(empty.continuity.connected,false);
  assert.equal(empty.continuity.edges,0);
});
