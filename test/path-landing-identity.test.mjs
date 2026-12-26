import './support/old-plan.mjs';
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {cityLayout} from '../pipeline/residential-paths.mjs';
import {baseLandings,residentialPaths,routedCenters,routedLandings} from '../src/city/residential-paths.js';

// Pinned from the solver report b901c871 and generated paths 1dc42c9e, not
// from the live parcel array. See docs/coordination/landing20.md for the join.
// Multiple legitimate starts can reach two front doors of the same plot.
const expected='8e00c43c4311354567f1eec4fa2c184cd8aed535f66a7fa546b809f374b9f4f2';
const digest=rows=>createHash('sha256').update(JSON.stringify(rows)).digest('hex');
const mm=v=>Math.round(v*1000)/1000;
function identity(index,door,start){
  const {plotX,plotZ,x,z,front}=door;
  return [index,[mm(plotX),mm(plotZ)],[mm(x),mm(z)],index>=baseLandings?'side':front?'front':'rear',start];
}

test('each route starts at the landing assigned by the solver, including secondary entries',async()=>{
  const {landings}=await cityLayout();
  assert.equal(residentialPaths.length,routedLandings.length);
  const rows=residentialPaths.map(({pts},i)=>{
    const k=routedLandings[i],door=landings[k];
    assert.ok(door,'missing landing '+k+' for route '+i);
    const row=identity(k,door,pts[0]);
    assert.deepEqual(row[1],routedCenters[i],'plot mismatch at route '+i+' landing '+k);
    return row;
  });
  assert.equal(digest(rows),expected,
    'Landing identity or route start changed. Compare the reviewed solver report before updating the fixture.');
});

test('a different front door within reach on the same plot changes route identity',()=>{
  // Route 183. Substituting the adjacent door satisfies both the existing
  // centre test and its 2.3 m reach test, even with the old index retained.
  const door={plotX:-472.293,plotZ:-785.827,x:-472.733,z:-792.167,front:true};
  const other={...door,x:-469.731,z:-791.643};
  const start=[-471.25,-792.75];
  for(const d of [door,other])assert.ok(Math.hypot(d.x-start[0],d.z-start[1])<2.3);
  const a=identity(334,door,start),b=identity(334,other,start);
  assert.deepEqual(a[1],b[1]);
  assert.notEqual(digest([a]),digest([b]));
  assert.notEqual(digest([a]),digest([identity(334,door,[-471.5,-792.75])]));
});
