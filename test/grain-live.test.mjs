import './old-plan.mjs';
import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {currentGrainRegister,probes} from '../tools/grain-doors.mjs';
import {study} from '../tools/service-alternatives.mjs';
import {prepareNeighborhoodPlan} from '../src/city/athens_neighborhoods.js';

const read=p=>readFileSync(new URL('..'+p,import.meta.url));
const signature=p=>createHash('sha256').update(read(p)).digest('hex');
const file=name=>JSON.parse(read('/docs/coordination/evidence/'+name+'.json'));
const live=()=>currentGrainRegister({read,signature});
const records=file('grain-alternatives-1dc42c9e');

test('withdrawal index keeps the original cohort and records each newly connected start',()=>{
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

test('a colliding short revision or mismatched atlas cannot select an earlier grain register',()=>{
  const bindings=file('lanes-1dc42c9e').sources;
  for(const changed of ['src/city/residential-paths.js','docs/Reconstruction.html']){
    const wrong=p=>p==='/'+changed?bindings[changed].slice(0,8)+'0'.repeat(56):bindings[p.slice(1)];
    assert.throws(()=>currentGrainRegister({read,signature:wrong}),/differs from the lane register/);
  }
});

test('live grain probes rederive every stored origin, board, distance and selected entrance',async()=>{
  const registered=live();
  assert.deepEqual(await study(true),registered);
  const {scene:{life}}=JSON.parse(read('/docs/Reconstruction.html').toString().split('id="data">')[1].split('</script>')[0]);
  const layout=prepareNeighborhoodPlan(),trials=probes(layout,life,registered);
  assert.ok(trials.some(t=>t.alt&&t.goal==='board'&&t.id==='lot--2152-3035'&&t.to.id===6477));
  const changed=structuredClone(registered);
  changed.entries[0][9]=!changed.entries[0][9];
  assert.throws(()=>probes(layout,life,changed),/origins, boards or entrances differ/);
});

test('retained controller trials include rejected landings and loaded three-rate returns',()=>{
  const evidence=kind=>file('provision-night-'+kind+'-20261219');
  for(const tag of ['carry','doors','supply','all']){
    const [env,rig]=evidence(tag);
    assert.equal(env.routeHash,file('lanes-1dc42c9e').sources['src/city/residential-paths.js']);
    assert.equal(env.atlasHash,file('service-alternatives-1dc42c9e').atlas);
    assert.equal(env.carts,6);
    if(tag==='carry'||tag==='doors')assert.equal(rig.digest,records.digest);
  }
  const [,{trials},...doors]=evidence('doors');
  assert.equal(doors.length,trials);
  assert.equal(doors.filter(row=>!row.clean).length,7);
  for(const r of doors.filter(row=>!row.clean)){
    assert.equal(r.goal,'landing');
    assert.ok(r.contacts.house.hits>0);
    assert.ok(doors.some(t=>t.goal==='foot'&&t.clean&&t.id===r.id&&t.to.id===r.to.id));
  }
  const carry=evidence('carry').slice(2);
  assert.deepEqual(carry.map(t=>t.hz),[30,60,90]);
  assert.ok(carry.every(t=>t.clean&&!t.hitFrames&&t.samples>0&&t.finish<=.04));
  const all=evidence('all');
  for(const [k,g] of file('service-alternatives-1dc42c9e').groups.entries()){
    assert.equal(all.find(r=>r.group===k).digest,g.digest);
    for(const c of g.cases)for(const alt of [true,false]){
      const row=all.find(r=>r.id===c.id&&r.alternative===alt&&r.to===(alt?c.to:g.removed)&&r.length===(alt?c.now:c.old));
      assert.ok(row&&row.finish<=.17&&!row.spawn&&!row.air&&!row.drops.length);
      assert.deepEqual(row.contacts,{});
    }
  }
});
