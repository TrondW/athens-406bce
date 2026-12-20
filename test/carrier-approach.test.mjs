import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {servicePath} from '../tools/household-routes.mjs';
import {pedestrianLine} from '../tools/pedestrian-line.mjs';
import {crossingLine} from '../tools/crossing-guide.mjs';
const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');
const archive=label=>JSON.parse(read('docs/coordination/evidence/'+label+'.json'));
const {parcels,network}=JSON.parse(read('docs/Reconstruction.html').split('id="data">')[1].split('</script>')[0]).scene.life;

test('carrier choices preserve endpoints, ignore side branches and reverse along the same line',()=>{
  const impact={gate:new Set(),wall:new Set()};
  const counts={gate:0,wall:0};
  let active=0;
  for(let i=0;i<parcels.length;i++)for(let k=0;k<7;k++){
    const p=servicePath(network,i,k);
    if(!p.length)continue;
    active++;
    const a=pedestrianLine(p),b=crossingLine(p);
    assert.equal(a.length,b.length);
    assert.deepEqual(p[0],b[0]);assert.deepEqual(p.at(-1),b.at(-1));
    const edits=b.flatMap(([x,z],n)=>Math.hypot(x-a[n][0],z-a[n][1])>1e-6?[n]:[]);
    if(!edits.length)continue;
    const key=b[edits[0]][1]>0?'wall':'gate';
    const reverse=crossingLine(p.toReversed()).toReversed();
    for(const [j,[x,z]] of reverse.entries())assert.ok(Math.hypot(x-b[j][0],z-b[j][1])<1e-6);
    if(key==='wall'){
      assert.equal(edits.length,1);
      assert.deepEqual(p[edits[0]],[-224,623]);
      assert.deepEqual(b[edits[0]],[-224,622.83]);
    }else{
      const street=p.findIndex(([x,z])=>x===-709.090339&&z===-718.613941);
      assert.ok(street>0&&street<p.length-1);
      assert.ok(p.some(([x,z])=>x===-711.5&&z===-715.75));
      assert.ok(p.some(([x,z])=>x===-508.016997&&z===-568.555241));
      assert.ok(p.some(([x,z])=>x===-580&&z===-610));
    }
    impact[key].add(i);counts[key]++;
  }
  assert.deepEqual([active,counts.wall,impact.wall.size,counts.gate,impact.gate.size],[31437,316,51,44,11]);
});

test('western entry at both widths, with the wagon rechecked on the way back',()=>{
  const fixed=archive('house-reader-verge-6c1eb0fe').extra.filter(t=>t.site==='entry');
  const {inputs,trials}=archive('sacred-crossing');
  const key=t=>[t.hz,t.radius,t.reverse,t.dir,t.offset];
  assert.equal(fixed.length,168);
  assert.equal(fixed.filter(t=>t.stalled).length,6);
  assert.deepEqual(trials.map(key),fixed.map(key));
  for(const [path,hash] of Object.entries(inputs)){
    if(path==='docs/Reconstruction.html')continue; // Other atlas studies can advance separately.
    assert.equal(createHash('sha256').update(read(path)).digest('hex'),hash,path);
  }
  assert.equal(trials.filter(t=>t.checks.some(c=>c.blocked)).length,18);
  for(const t of trials){
    assert.equal(t.checks.length,2);
    assert.notEqual(t.checks[0].fromNorth,t.checks[1].fromNorth);
    assert.ok(t.clean&&t.min>.25&&t.finish<=.08&&t.turn>0&&t.turn<t.ticks);
    assert.deepEqual([t.spawn,t.air,t.contacts],[0,0,{}]);
  }
});
