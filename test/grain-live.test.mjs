import './support/old-plan.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {study} from '../tools/service-alternatives.mjs';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';
import {evidence,needs,optional,record,snapshot} from './support/evidence.mjs';

const read=p=>readFileSync(new URL('..'+p,import.meta.url));
const signature=p=>createHash('sha256').update(read(p)).digest('hex');
const at=name=>evidence(name+'.json'),file=name=>record(at(name));
const binding=evidence('service-atlas-binding.mjs');
const {verified}=await optional(binding);
const {currentGrainRegister,probes}=await optional('tools/grain-doors.mjs',binding);
const [grain,lanes,services]=['grain-alternatives','lanes','service-alternatives'].map(name=>at(name+'-1dc42c9e'));
const records=record(grain);

test('withdrawal index keeps the original cohort and records each newly connected start',needs(grain,at('grain-alternatives'),services),()=>{
  const old=file('grain-alternatives'),index=new Map(records.entries.map(row=>[row[0],row]));
  assert.equal(index.size,records.entries.length);
  assert.deepEqual(records.vendors,old.vendors);
  for(const row of old.entries){assert.deepEqual(index.get(row[0]),row);index.delete(row[0]);}
  assert.deepEqual([...index.keys()].sort(),['lot--3377-5615','lot--4827-1892','lot-1375-3299']);
  const summary=file('service-alternatives-1dc42c9e').groups[2];
  assert.equal(records.digest,summary.digest);
  assert.equal(records.entries.length,summary.starts);
  assert.equal(records.entries.filter(t=>t[1]==='home').length,summary.homes.starts);
});

test('a colliding short revision or mismatched atlas cannot select an earlier grain register',needs(binding,lanes),()=>{
  const bindings=file('lanes-1dc42c9e').sources;
  for(const changed of ['src/city/residential-paths.js','docs/Reconstruction.html']){
    const wrong=p=>p==='/'+changed?bindings[changed].slice(0,8)+'0'.repeat(56):bindings[p.slice(1)];
    assert.throws(()=>currentGrainRegister({read,signature:wrong}),/differs from the lane register/);
  }
});

const paths='src/city/residential-paths.js';
const dated=snapshot({made:'18 December',tool:'tools/lane-register.mjs --write and tools/service-alternatives.mjs --grain',
  sources:()=>({[paths]:record(lanes).sources[paths],'docs/Reconstruction.html':verified})},binding,lanes,grain);
test('live grain probes rederive every stored origin, board, distance and selected entrance',dated,async()=>{
  const registered=currentGrainRegister({read,signature});
  assert.deepEqual(await study(true),registered);
  const {scene:{life}}=JSON.parse(read('/docs/Reconstruction.html').toString().split('id="data">')[1].split('</script>')[0]);
  const layout=prepareNeighborhoodPlan(),trials=probes(layout,life,registered);
  assert.ok(trials.some(t=>t.alt&&t.goal==='board'&&t.id==='lot--2152-3035'&&t.to.id===6477));
  const changed=structuredClone(registered);
  changed.entries[0][9]=!changed.entries[0][9];
  assert.throws(()=>probes(layout,life,changed),/origins, boards or entrances differ/);
});

const nights=['carry','doors','supply','all'],night=kind=>'provision-night-'+kind+'-20261219';
test('retained controller trials include rejected landings and loaded three-rate returns',needs(lanes,grain,services,...nights.map(night).map(at)),()=>{
  const trials=kind=>file(night(kind));
  for(const tag of nights){
    const [env,rig]=trials(tag);
    assert.equal(env.routeHash,file('lanes-1dc42c9e').sources['src/city/residential-paths.js']);
    assert.equal(env.atlasHash,file('service-alternatives-1dc42c9e').atlas);
    assert.equal(env.carts,6);
    if(tag==='carry'||tag==='doors')assert.equal(rig.digest,records.digest);
  }
  const [,rig,...doors]=trials('doors');
  assert.equal(doors.length,rig.trials);
  assert.equal(doors.filter(row=>!row.clean).length,7);
  for(const r of doors.filter(row=>!row.clean)){
    assert.equal(r.goal,'landing');
    assert.ok(r.contacts.house.hits>0);
    assert.ok(doors.some(t=>t.goal==='foot'&&t.clean&&t.id===r.id&&t.to.id===r.to.id));
  }
  const carry=trials('carry').slice(2);
  assert.deepEqual(carry.map(t=>t.hz),[30,60,90]);
  assert.ok(carry.every(t=>t.clean&&!t.hitFrames&&t.samples>0&&t.finish<=.04));
  const all=trials('all');
  for(const [k,g] of file('service-alternatives-1dc42c9e').groups.entries()){
    assert.equal(all.find(r=>r.group===k).digest,g.digest);
    for(const c of g.cases)for(const alt of [true,false]){
      const row=all.find(r=>r.id===c.id&&r.alternative===alt&&r.to===(alt?c.to:g.removed)&&r.length===(alt?c.now:c.old));
      assert.ok(row&&row.finish<=.17&&!row.spawn&&!row.air&&!row.drops.length);
      assert.deepEqual(row.contacts,{});
    }
  }
});
