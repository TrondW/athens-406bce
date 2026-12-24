// Test the dated trial, including its negative controls. Reproduction of the
// graph and the two controller radii is separate from this lightweight check.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evidence,needs,record} from './support/evidence.mjs';

const trial=evidence('koile-6978.json'),walk=evidence('koile-6978-walk.json');
const a=record(trial),w=record(walk);
const length=pts=>pts.slice(1).reduce((v,[x,z],j)=>v+Math.hypot(x-pts[j][0],z-pts[j][1]),0);
const close=(a,b)=>assert(Math.abs(a-b)<.0001);

test('all mapped produce doors are considered and the closest in plan would make the walk longer',needs(trial,walk),()=>{
  assert.equal(a.hashes['docs/Reconstruction.html'],w.env.atlasHash);
  assert.equal(a.hashes['src/city/residential-paths.js'],w.env.routeHash);
  assert.equal(a.hashes['src/city/athens_neighborhoods.js'],w.hash['/src/city/athens_neighborhoods.js']);
  assert.equal(a.ranking.length,30);
  assert.equal(a.ranking.flatMap(row=>row.doors).length,50);
  for(const [i,r] of a.ranking.entries()){
    assert(r.front&&r.count===r.doors.length);
    assert(!i||r.cost>=a.ranking[i-1].cost);
    close(r.cost,Math.min(...r.doors.map(q=>q.travel)));
    close(r.direct,Math.min(...r.doors.map(q=>length([a.start,q.at]))));
  }
  const nearest=a.ranking.toSorted((x,y)=>x.direct-y.direct)[0];
  assert.equal(a.ranking.indexOf(nearest),7);
  assert.equal(Math.round(nearest.cost),1079);
  assert.equal(a.ranking[0].id,'lot--4934--1332');
  close(length(a.points.real),a.ranking[0].cost);
  assert.equal(Math.round(a.current.distance),909);
});

test('the trial adds one exterior segment chain without moving the seller, home or doorways',needs(trial),()=>{
  const {real,direct,bypass}=a.points,{line,checks,cost,saved}=a.trial;
  assert.equal(checks.length,line.length-1);
  assert.deepEqual([a.scan.screened,a.scan.clear.length],[1677,10]);
  for(const p of [direct,bypass]){
    assert.deepEqual(p[0],real[0]);
    assert.deepEqual(p.at(-1),real.at(-1));
  }
  assert.deepEqual(bypass.slice(59,63),line);
  assert.deepEqual([...bypass.slice(0,60),...bypass.slice(62)],direct);
  assert(checks.every(t=>t.min>1.23&&t.allowed&&Math.max(t.native,t.grade)<.129&&t.length/t.steps<=.050001));
  assert(a.trial.minPnyx>1);
  assert.equal(a.trial.feet[0].front,false);
  assert.equal(a.trial.feet[0].id,6534);
  assert(a.trial.feet[0].gap>3.62);
  close(length(line),a.trial.length);
  close(length(bypass),cost);
  close(a.current.distance-cost,saved);
  close(a.trial.before+a.trial.length+a.trial.after,cost);
  assert.equal(Math.round(cost),726);
});

test('provider changes and coordinate-only changes stay distinct',needs(trial),()=>{
  const {affected}=a.trial;
  const rows=affected.flatMap(p=>p.changes);
  const differ=([,j,m,k,d])=>j!==k||m!==d;
  assert.equal(rows.filter(r=>r[1]!==r[3]).length,160);
  assert.equal(rows.filter(differ).length,230);
  assert.equal(rows.length,231);
  assert.equal(affected.filter(p=>p.changes.some(differ)).length,90);
  assert.equal(affected.length,91);
  assert.deepEqual(affected.find(p=>p.lot===a.origin).changes,[[6,'lot--4934--1332',909,'lot--4934--1332',726]]);
  assert.deepEqual(affected.filter(p=>!p.changes.some(differ)).map(p=>p.lot),['lot--7767-1283']);
});

test('straight trial hits a trunk, bent trial clears it but leaves unprotected grass',needs(walk),()=>{
  assert.deepEqual([w.env.carts,w.env.people,w.env.trunks],[6,false,8931]);
  assert(w.bark[0].gap<.42&&w.bypassBark[0].gap>1.24);
  assert.equal(w.roots.length,18);
  assert(w.roots.every(p=>p.gap<=.69));
  assert.equal(w.trials.length,24);
  for(const t of w.trials){
    assert(t.turn>0&&t.finish<=.08&&!t.spawn&&!t.air);
    if(t.name==='direct')assert(!t.clean&&t.contacts.tree.hits>0);
    else assert(t.clean&&!Object.keys(t.contacts).length);
  }
  for(const radius of [.42,.50]){
    const trials=w.trials.filter(t=>t.radius===radius);
    for(const name of ['real','direct','bypass'])assert(trials.some(t=>t.name===name&&t.hz===60));
    for(const hz of [30,60,90])for(const offset of [0,-.12,.12]){
      assert(trials.some(t=>t.name==='bend'&&t.offset===offset&&t.hz===hz));
    }
  }
});
