// Dated movement study. These checks survive future route order changes.
import {test} from 'node:test';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {evidence,needs,record} from './support/evidence.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url));
const probe=evidence('lane-probe-20261218.json'),replay=evidence('lane-replay-20261218.json');
const {control,rejected,candidate}=record(probe)??{};
const ids=[1458,1460,8122,8028,6978];
const pairs=[[1458,1460],[8122,8028],[6978,7069]];
const distance=([x,z],[u,v])=>Math.hypot(x-u,z-v);
const get=(r,id)=>r.flights.find(f=>f.id===id);
const walks=(r,id)=>r.walks.filter(t=>t.id===id);

test('three trials use the same source and walking setup, with three time steps and offsets',needs(probe),()=>{
  const rig=createHash('sha256').update(read('tools/lane-probe.mjs')).digest('hex');
  assert.match(control.hashes.baseline,/^700d3fad/);
  assert.equal(control.hashes.trial,control.hashes.baseline);
  for(const v of [control,rejected,candidate]){
    assert.equal(v.hashes.rig,rig);
    assert.equal(v.hashes.baseline,control.hashes.baseline);
    assert.equal(v.hashes.worldSetup,control.hashes.worldSetup);
    for(const key of ['routeHash','doorHash','atlasHash'])assert.equal(v.world[key],control.world[key]);
    const {trunks,carts,people,radius,playerBraking}=v.world;
    assert.deepEqual([trunks,carts,people,radius,playerBraking,v.speed],[8931,6,false,.42,true,1.32]);
    assert.deepEqual(v.flights.map(f=>f.id),ids);
    assert.equal(v.walks.length,45);
    for(const id of ids){
      const f=get(v,id),old=get(control,id);
      assert.deepEqual(f.origin,old.origin);
      assert.equal(f.yaw,old.yaw);
      assert.deepEqual(f.turn,old.turn);
      assert.deepEqual(f.lane.at(-1),old.lane.at(-1));
      const cases=walks(v,id);
      assert.deepEqual(cases.map(t=>[t.hz,t.side]),[30,60,90].flatMap(hz=>[0,-.12,.12].map(x=>[hz,x])));
      for(const t of cases){
        assert.ok(t.ticks>0&&t.moved>0);
        assert.equal(t.clean,!t.stop&&t.finish<=.08&&t.spawn===0&&t.reversal>0&&t.air===0&&!Object.keys(t.contacts).length);
      }
    }
  }
});

test('direct controls lose support and the discarded fit breaks its previously served neighbour',needs(probe),()=>{
  for(const [id] of pairs)assert.ok(walks(control,id).every(t=>!t.clean&&t.air>0));
  for(const id of [1460,8028])assert.ok(walks(control,id).every(t=>t.clean));
  for(const id of [1458,8122])assert.equal(get(control,id).transfer.clear,0);
  assert.equal(walks(control,6978).filter(t=>t.stop).length,8);
  assert.ok(walks(control,6978).every(t=>Object.keys(t.contacts).length>0));
  assert.ok(walks(rejected,1458).every(t=>t.clean));
  assert.ok(walks(rejected,1460).every(t=>t.air>0&&!t.clean));
  assert.ok(get(rejected,1460).scan.every(s=>s.peak>1&&s.atPeak<.29));
});

// Independently sample each edge every millimetre against the rotated
// reservation rectangles. Only a transfer may omit its own flight.
function clearance(a,b,boxes){
  const n=Math.ceil(distance(a,b)*1000);
  let gap=Infinity;
  for(const {cx,cz,rotY,halfW,halfD} of boxes){
    const c=Math.cos(rotY),s=Math.sin(rotY);
    for(let k=0;k<=n;k++){
      const x=a[0]+(b[0]-a[0])*k/n-cx,z=a[1]+(b[1]-a[1])*k/n-cz;
      const u=Math.max(0,Math.abs(c*x-s*z)-halfW),v=Math.max(0,Math.abs(s*x+c*z)-halfD);
      gap=Math.min(gap,Math.hypot(u,v));
    }
  }
  return gap;
}

test('all five transfers and seven wear segments clear the stated strips and preserve the existing mouths',needs(probe),()=>{
  assert.deepEqual(candidate.flights.flatMap(f=>f.geometry).length,7);
  for(const [id,receiver] of pairs)assert.equal(get(candidate,id).receiver,receiver);
  for(const f of candidate.flights){
    assert.ok(Math.abs(distance(f.origin,f.foot)-f.run)<1e-6);
    assert.ok(f.step>0&&f.rise>0&&f.rise<=.22&&f.first>0&&f.first<=.22);
    assert.ok(f.going>=.23&&f.width>=1.72);
    const pts=[f.foot,...f.lane];
    const edges=[f.transfer,...f.geometry];
    assert.equal(edges.length,pts.length-1);
    for(const [i,e] of edges.entries()){
      const gap=clearance(pts[i],pts[i+1],i?[...f.near,f.stair]:f.near);
      assert.ok(Math.abs(gap-e.clear)<.00051,'clearance at '+[f.id,i]);
      assert.ok(e.clear>.548&&e.grade<=.46);
      assert.ok(Math.abs(distance(pts[i],pts[i+1])-e.length)<1e-6);
    }
    assert.deepEqual(f.scan.map(s=>s.side),[0,-.12,.12]);
    assert.ok(f.scan.every(s=>s.peak>0&&s.peak<.20));
  }
  for(const [a,b] of pairs.slice(0,2))assert.deepEqual(get(candidate,a).lane.at(-1),get(candidate,b).lane[0]);
  assert.ok(candidate.walks.every(t=>t.clean&&t.deviation<.08&&t.step<.11));
  assert.equal(candidate.walks.reduce((n,t)=>n+t.ticks,0),39047);
  assert.equal(candidate.walks.reduce((n,t)=>n+t.moved,0).toFixed(2),'850.51');
});

test('the isolated generator export matches every previously proposed walk record',needs(probe,replay),()=>{
  const path=fileURLToPath(new URL('../tools/lane-replay.mjs',import.meta.url));
  const output=execFileSync(process.execPath,[path,'--verify'],{encoding:'utf8'});
  assert.match(output,/Matched 45 trial records and all five approaches/);
});
