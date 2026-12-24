import {test} from 'node:test';
import assert from 'node:assert/strict';
import {digest,evidence,needs,record} from './support/evidence.mjs';

// Compare dated evidence. tools/lane-register.mjs separately checks the live
// atlas and the ignored solver report, which may advance beyond this survey.
const [before,after,routing,walk,replay]=['lanes-5d398484','lanes-e6c39a7b','lanes-routing-trial-20261218',
  'lane-walk-e6c39a7b','lane-replay-20261218'].map(name=>evidence(name+'.json'));
const [previous,installed,study,current,trial]=[before,after,routing,walk,replay].map(record);

test('the installed paths, controller, map and residual register refer to the same generation',needs(after,routing,walk,replay),()=>{
  const final=study.variants.at(-1);
  assert.equal(digest(after),'dada28abd7428912f9281bdb65ef9db7b782193da8e11ead02d8f35611007409');
  assert.equal(final.paths,trial.loaded.routes);
  assert.equal(final.paths,current.world.routeHash);
  assert.deepEqual(installed.sources,{
    'out/reconstruction/residential-paths.json':final.report,
    'src/city/residential-paths.js':final.paths,
    'docs/Reconstruction.html':current.world.atlasHash
  });
  assert.deepEqual([final.shifted,final.lost,final.changedLength,final.identicalSideDoors],[[],[],[],true]);
  assert.deepEqual(final.added.map(r=>[r.id,r.trace]),[[1458,785],[6978,3527],[8122,4078]]);
  assert.deepEqual(study.services.groups,Array(7).fill(4485));
  assert.equal(study.services.altered,21);
});

test('only the three isolated single-front homes leave the register',needs(before,after),()=>{
  assert.deepEqual(installed.counts,{front:3830,rear:475,side:180,isolated:329,blocked:77,outsideAudit:154});
  assert.deepEqual(installed.outsideAudit,previous.outsideAudit);
  const byLot=new Map(installed.plots.map(p=>[p.id,p]));
  assert.equal(byLot.size,406);
  const resolved=previous.plots.filter(p=>!byLot.has(p.id));
  assert.deepEqual(resolved.map(p=>[p.id,p.status,p.fronts.map(f=>f.index)]),[
    ['lot--6482--6049','isolated',[1458]],
    ['lot--6642-1413','isolated',[6978]],
    ['lot-1154-2780','isolated',[8122]]
  ]);
  // Pockets and traces are numbered anew. Check every retained coordinate,
  // neighbour, obstacle flag, width, action and street ID, including 9574.
  const comparable=({fronts,...plot})=>({...plot,fronts:fronts.map(({pocket,shared,...f})=>
    ({...f,shared:{...shared,id:undefined}}))});
  for(const p of previous.plots)if(byLot.has(p.id)){
    assert.deepEqual(comparable(byLot.get(p.id)),comparable(p));
  }
  assert.ok(byLot.get('lot--800-5045').fronts.some(f=>f.index===9574));
  assert.ok(installed.plots.some(p=>p.fronts.some(f=>f.index===6842)));
});

test('overlapping isolated pockets count households once and leave the blocked cells separate',needs(after),()=>{
  const fronts=installed.plots.flatMap(p=>p.fronts);
  assert.equal(new Set(fronts.map(f=>f.index)).size,519);
  assert.equal(fronts.filter(f=>f.status==='isolated').length,408);
  const groups=installed.pockets;
  assert.equal(groups.length,187);
  assert.equal(groups.flatMap(g=>g.lots).length,356);
  assert.equal(groups.filter(g=>g.first.action==='perimeter').length,34);
  assert.equal(groups.filter(g=>g.first.action==='turn').length,153);
  assert.equal(installed.blockedCells.length,63);
  for(const [rows,status] of [[groups,'isolated'],[installed.blockedCells,'blocked']]){
    assert.deepEqual(new Set(rows.flatMap(g=>g.lots)),
      new Set(installed.plots.filter(p=>p.status===status).map(p=>p.id)));
  }
});

test('all five installed approaches reproduce the short return trials at three frame rates and offsets',needs(walk,replay),()=>{
  assert.equal(current.variant,'installed');
  assert.equal(current.hashes.baseline,current.hashes.trial);
  assert.deepEqual(current.flights,trial.run.flights);
  assert.deepEqual(current.walks,trial.run.walks);
  assert.deepEqual([current.world.radius,current.world.carts,current.world.trunks,current.world.people],[.42,6,8931,false]);
  assert.equal(current.walks.length,45);
  for(const id of [1458,1460,6978,8028,8122])for(const hz of [30,60,90])for(const side of [0,-.12,.12]){
    const w=current.walks.find(t=>t.id===id&&t.hz===hz&&t.side===side);
    assert.ok(w.clean&&w.deviation<.034&&w.finish<=.08&&w.reversal>0&&w.reversal<w.ticks);
    assert.deepEqual([w.spawn,w.air,w.contacts],[0,0,{}]);
  }
});
