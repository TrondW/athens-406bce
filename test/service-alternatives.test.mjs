import test from 'node:test';
import assert from 'node:assert/strict';
import {peak,withdrawals} from '../tools/service-alternatives.mjs';
import {evidence,needs,record} from './support/evidence.mjs';
const [study,grainStudy,walks]=['service-alternatives','grain-alternatives','service-alternative-walks'].map(name=>evidence(name+'.json'));
test('ties use the lower provider index and absent starts never count',()=>{
  assert.equal(peak([[-1,null],[5,0],[2,5],[-1,null]]),2);
  assert.equal(peak([[-1,null]]),-1);
});
test('withdrawal keeps missing pairs and unrelated destinations fixed and records a lost connection',()=>{
  const a=[[1,21],[1,0],[2,0],[-1,null]];
  const b=[[2,21],[-1,null],[2,0],[-1,null]];
  assert.deepEqual(withdrawals(a,b,1),[{i:0,j:2,old:21,now:21,extra:0},{i:1,j:-1,old:0,now:null,extra:null}]);
  for(const [i,pair] of [[0,[2,20]],[0,[1,21]],[2,[2,1]],[3,[2,5]]])
    assert.throws(()=>withdrawals(a,b.with(i,pair),1));
});
test('grain alternatives account for every choice and distinguish homes from other origins',needs(study,grainStudy),()=>{
  const {groups}=record(study),grain=groups[2];
  const {entries,vendors,digest}=record(grainStudy);
  assert.equal(digest,grain.digest);
  assert.equal(entries.length,grain.starts);
  assert.equal(new Set(entries.map(r=>r[0])).size,grain.starts);
  assert.equal(entries.filter(r=>r[1]==='home').length,grain.homes.starts);
  assert.equal(entries.filter(r=>r[1]==='home'&&r[7]>500).length,grain.homes.over500);
  for(const d of grain.destinations){
    assert.ok(vendors.some(v=>v.id===d.id&&v.public));
    assert.equal(entries.filter(r=>r[8]===d.id).length,d.starts);
  }
  for(const r of entries){
    assert.notEqual(r[8],grain.removed);
    assert.equal(r[6]-r[5],r[7]);
  }
});
test('each district example has two distinct, complete controller returns bound to the search',needs(study,walks),()=>{
  const {atlas,groups}=record(study);
  const [run,...rows]=record(walks);
  assert.equal(run.atlasHash,atlas);
  assert.equal(run.people,false);
  assert.equal(run.carts,6);
  assert.ok(run.roadside&&run.careful);
  const samples=rows.filter(r=>r.id);
  assert.equal(samples.length,groups.reduce((s,g)=>s+2*g.cases.length,0));
  for(const [k,g] of groups.entries()){
    assert.equal(rows.find(r=>r.group===k).digest,g.digest);
    for(const c of g.cases)for(const alternate of [false,true]){
      const pair=samples.filter(r=>r.id===c.id&&r.to===(alternate?c.to:g.removed)&&
        r.alternative===alternate&&r.length===(alternate?c.now:c.old));
      assert.equal(pair.length,1);
      const [r]=pair;
      assert.ok(r.finish<=.17&&r.spawn===0&&r.air===0&&!r.obstruction);
      assert.deepEqual(r.contacts,{});
    }
  }
});
