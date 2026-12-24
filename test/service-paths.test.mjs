import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {servicePath,serviceGroups} from '../tools/household-routes.mjs';
import {residentialPaths,routedCenters,directCenters,directPoints} from '../src/city/residential-paths.js';

const html=readFileSync(new URL('../docs/Reconstruction.html',import.meta.url),'utf8');
const {scene}=JSON.parse(html.split('id="data">')[1].split('</script>')[0]);
const {parcels,network,neighbors}=scene.life;

test('the saved atlas contains the current household wear network',()=>{
  const installed=new Set(scene.paths.map(p=>JSON.stringify(p.pts)));
  for(const {pts} of residentialPaths)assert.ok(installed.has(JSON.stringify(pts)),JSON.stringify(pts));
});

test('every drawn household errand reaches an appropriate provider and matches its advertised distance',()=>{
  // Multi-frontage plots can legitimately have different doors for two
  // errands. Check each endpoint against the exact set of audited landings.
  const doors=new Map();
  function attach([x,z],point){
    const key=x.toFixed(3)+','+z.toFixed(3);
    if(!doors.has(key))doors.set(key,new Set());
    // Graph nodes are integer micrometres. Angled exits are kept at
    // full floating-point precision in the solver.
    doors.get(key).add(point.map(v=>Math.round(v*1e6)/1e6).join());
  }
  routedCenters.forEach((c,i)=>attach(c,residentialPaths[i].pts[0]));
  directCenters.forEach((c,i)=>attach(c,directPoints[i]));
  for(const [i,p] of parcels.entries()){
    assert.equal(p[14].length,serviceGroups.length);
    const visits=p[14].concat(network.goods.map(list=>list[i]));
    assert.equal(visits.length,7);
    const roles=serviceGroups.concat([['bread'],['produce']]);
    for(const [k,[j,metres]] of visits.entries()){
      const pts=servicePath(network,i,k);
      if(j===-1){
        assert.equal(metres,null);
        assert.equal(pts.length,0);
        continue;
      }
      assert.ok(pts.length>0,p[0]);
      assert.ok(roles[k].includes(parcels[j][2]),p[0]);
      assert.ok(servicePath(network,j,k).length>0);
      const length=pts.slice(1).reduce((sum,[x,z],n)=>sum+Math.hypot(x-pts[n][0],z-pts[n][1]),0);
      assert.ok(Math.abs(length-metres)<=.501,[p[0],k,length,metres].join(' '));
      assert.ok(doors.get(p[15])?.has(pts[0].join()),'unrelated start '+p[0]);
      assert.ok(doors.get(parcels[j][15])?.has(pts.at(-1).join()),'unrelated destination '+parcels[j][0]);
    }
    for(const [j,d] of neighbors[i]){
      assert.notEqual(i,j);
      // Use plot positions. An asymmetric building shifts its collision centre.
      const [x,z]=p[15].split(',').map(Number),[u,v]=parcels[j][15].split(',').map(Number);
      // The atlas rounds each coordinate to 1 mm after ranking neighbors.
      assert.ok(Math.abs(Math.hypot(x-u,z-v)-d)<=.5+Math.SQRT2*.001);
      assert.ok(d<=28);
    }
  }
});
test('a broken or cyclic walk cannot hang the atlas',()=>{
  const sample={starts:[[0]],points:[[1,1]],onward:[[0]]};
  assert.throws(()=>servicePath(sample,0,0),/Broken service path/);
  sample.onward[0][0]=111;
  assert.throws(()=>servicePath(sample,0,0),/Broken service path/);
});

import {approachPath,bankApproaches,atBank} from '../tools/bridge-approaches.mjs';
import {ANCIENT_ROADS,roadTrace} from '../src/city/athens_master_plan.js';

test('transverse walks clear Eridanos ramp toes without changing street or landing endpoints',()=>{
  const streets=ANCIENT_ROADS.map(r=>({pts:roadTrace(r)}));
  const all=streets.concat(residentialPaths);
  const changed=all.filter(p=>p!==approachPath(p));
  assert.equal(changed.length,2);
  for(const [i,path] of changed.entries()){
    const {pts}=approachPath(path);
    assert.deepEqual([pts[0],pts.at(-1)],[path.pts[0],path.pts.at(-1)]);
    const site=bankApproaches[i];
    let checked=0;
    for(let k=1;k<pts.length;k++){
      const [a,b]=atBank(site,pts[k-1]),[u,v]=atBank(site,pts[k]);
      if(a*u>=0)continue;
      const across=b-a*(v-b)/(u-a);
      if(Math.abs(across+site.toe)<4){
        assert.ok(across< -site.toe-.42);
        checked++;
      }
    }
    assert.equal(checked,1);
    const longitudinal={pts:[[site.x,site.z],[site.x+1,site.z+.1]]};
    assert.equal(approachPath(longitudinal),longitudinal);
  }
});


test('customers never have to reach a front display from a private rear or side entry',()=>{
  for(const p of parcels){
    if(p[9]||['bread','produce','retail','grain','wine'].includes(p[2])){
      assert.ok(p[6],p[0]);
      assert.equal(p[12],'front',p[0]);
    }
    for(const k of [2,3]){
      const [j]=p[14][k];
      if(j>=0)assert.equal(parcels[j][12],'front',p[0]+' to '+parcels[j][0]);
    }
  }
  const former=parcels.find(p=>p[0]==='lot-4456--2207');
  if(former[12]==='rear'){
    assert.equal(former[9],false);
    assert.notEqual(former[2],'grain');
  }
});


test('a request for bread cannot lead to a produce seller, or vice versa',()=>{
  const get=id=>parcels.findIndex(p=>p[0]===id);
  const i=get('lot--8027--4949');
  const [[a,x],[b,y]]=network.goods.map(rows=>rows[i]);
  assert.equal(parcels[a][2],'bread');
  assert.equal(parcels[b][2],'produce');
  assert.equal(Math.min(x,y),parcels[i][14][3][1]);
  assert.notEqual(a,b);
  assert.match(html,/\[0,1,2,5,6,4\]\.map/);
});

import {tripodsMarketWalk} from '../tools/household-routes.mjs';
import {pedestrianLine} from '../tools/pedestrian-line.mjs';
import {tripodsObstacles} from '../src/living/market-stock.js';
import {crossesFootprint} from '../pipeline/narrow-passages.mjs';
import {slopeWalks} from '../src/city/peripatos-route.js';

const stock=[];
tripodsObstacles({addOBB:b=>stock.push(b),addCylinder:b=>stock.push({...b,rotY:0,halfW:b.radius,halfD:b.radius})},()=>0);
function clearOfStock(pts,who=''){
  for(let i=1;i<pts.length;i++)for(const b of stock)
    assert.ok(!crossesFootprint(...pts[i-1],...pts[i],b,.42),who+' '+b.tag);
}

test('the seven Tripods starts reach every service via real landings, with no route fabricated for a missing start',()=>{
  const previousGaps=['lot-2800-432','lot-2436-634','lot-2452-339','lot-2515-494',
    'lot-2702-291','lot-2723-617','lot-2385-829'];
  const count={};
  let served=0;
  for(const [i,p] of parcels.entries()){
    const connected=Number.isFinite(p[7])&&p[7]>=0;
    const visits=p[14].concat(network.goods.map(list=>list[i]));
    const reached=visits.filter(([j])=>j>=0).length;
    // D34 moved the wall and its roads, and some errands of connected plots
    // lost their way. A plot without a landing still has none at all.
    if(!connected)assert.equal(reached,0,p[0]);
    served+=reached;
    const label=connected?'connected':p[12]??'outside';
    count[label]=(count[label]??0)+1;
    if(previousGaps.includes(p[0])){
      assert.equal(reached,7,p[0]);
      const water=servicePath(network,i,0);
      assert.ok(water.some(([x,z])=>x===218&&z===62),p[0]);
      // The donkey no longer stands in the loading bay (442ec26). Walks may
      // pass there, clear of it and of everything else set down in the market.
      for(let k=0;k<7;k++)clearOfStock(servicePath(network,i,k),p[0]);
    }
  }
  assert.deepEqual(count,{connected:4491,blocked:71,isolated:329,outside:154});
  assert.ok(served>.7*7*count.connected,served+' errands');
  assert.equal(parcels.filter(p=>previousGaps.includes(p[0])).length,7);
});

test('the apron walk clears market stock and the pack animal, then follows the actual last slope segment',()=>{
  // The donkey waits across the Olympieion road, off this walk altogether.
  const pack=stock.find(b=>b.tag==='prop:pack-donkey');
  assert.ok(pack&&!crossesFootprint(232.5,53.75,228,53.25,pack,.42));
  const {pts}=tripodsMarketWalk;
  assert.deepEqual(pts.slice(0,2),slopeWalks[0].pts.slice(-2));
  clearOfStock(pts);
});

test('a walking-side choice is reversible, keeps both landings and leaves the stored route intact',()=>{
  const i=parcels.findIndex(p=>p[0]==='lot-2800-432');
  const pts=servicePath(network,i,0),original=structuredClone(pts);
  const walk=pedestrianLine(pts);
  assert.deepEqual(pts,original);
  assert.deepEqual(walk[0],pts[0]);
  assert.deepEqual(walk.at(-1),pts.at(-1));
  assert.deepEqual(walk,pedestrianLine([...pts].reverse()).reverse());
  assert.notDeepEqual(walk,pts);
  for(const [i,[x,z]] of walk.entries())assert.ok(Math.hypot(x-pts[i][0],z-pts[i][1])<=1.83);
});

test('two recovered fronts reach a neighbour’s lane from their own first wear point',()=>{
  for(const [id,start,junction,other,access,least] of [
    ['lot-296--6945',[26.423427,-700.561652],[27.5,-701.5],'lot-222--7064','rear',7],
    // This pair lies outside the city since D34 moved the wall and its roads.
    // No way leads from it to a shrine or a baker. Both plots lose them alike.
    ['lot--303-5271',[-31.54,535.964],[-33,535.5],'lot--313-5452','front',5],
  ]){
    const i=parcels.findIndex(p=>p[0]===id),j=parcels.findIndex(p=>p[0]===other);
    assert.equal(parcels[i][12],'front');
    assert.equal(parcels[j][12],access);
    let reached=0;
    for(let k=0;k<7;k++){
      const line=servicePath(network,i,k),lane=servicePath(network,j,k);
      if(!lane.length){assert.equal(line.length,0,id+' '+k);continue}
      reached++;
      assert.deepEqual(line[0],start);
      assert.deepEqual(line.slice(2),lane);
      assert.deepEqual(line[2],junction);
    }
    assert.ok(reached>=least,id+' '+reached);
  }
});

import {eastBankWalk} from '../tools/bridge-approaches.mjs';
import {eastRingCrossing} from '../src/city/agrai.js';

test('the eastern bank walk joins the street below the ramp in both directions',()=>{
  const ring=eastRingCrossing,tip=[69.5,-556],at=[75,-562];
  const paths=eastBankWalk(residentialPaths);
  const diffs=paths.filter((p,i)=>p!==residentialPaths[i]);
  assert.equal(diffs.length,1);
  const changed=diffs[0],old=residentialPaths[paths.indexOf(changed)];
  assert.deepEqual(old.pts.slice(-2),[at,tip]);
  assert.deepEqual(changed.pts.slice(0,-2),old.pts.slice(0,-1));
  const [bend,join]=changed.pts.slice(-2);
  const toe=2.5+.9+ring.ramps[0];
  // The flank is oblique. Divide by the stretch to get metres measured
  // normal to that side. Check both ends, since each leg is linear.
  for(const p of [at,bend]){
    const [u]=atBank(ring,p);
    assert.ok((u-ring.half)/Math.hypot(1,ring.skew)>1);
  }
  for(const p of [bend,join])assert.ok(atBank(ring,p)[1]<=-toe-.94);
  assert.ok(Math.abs(atBank(ring,join)[0])<1e-6);
  assert.throws(()=>eastBankWalk([{pts:[at,tip]}]),/Recheck east ramp/);
  const key=p=>p.map(x=>+x.toFixed(6)).join();
  let east=0,west=0;
  for(let i=0;i<parcels.length;i++)for(let k=0;k<7;k++){
    const pts=servicePath(network,i,k);
    let j=-1;
    for(const [n,p] of pts.entries()){
      assert.ok(p[0]!==tip[0]||p[1]!==tip[1]);
      if(p[0]===63.569315&&p[1]===-558.595499)j=n;
    }
    // Nobody gets from the bank to the street, or back, by another way.
    assert.equal(j>=0,[at,join].every(q=>pts.some(p=>key(p)===key(q))));
    if(j<0)continue;
    const pair=[key(pts[j-1]),key(pts[j+1])];
    if(pair[0]===key(at))west++;
    else {pair.reverse();east++}
    assert.deepEqual(pair,[key(at),key(join)]);
  }
  assert.ok(east>0&&west>0);
});
