import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {servicePath} from '../tools/household-routes.mjs';
import {pedestrianLine} from '../tools/pedestrian-line.mjs';
import {crossingLine} from '../tools/crossing-guide.mjs';
import {evidence,record,snapshot} from './support/evidence.mjs';
const atlas=readFileSync(new URL('../docs/Reconstruction.html',import.meta.url),'utf8');
const {parcels,network}=JSON.parse(atlas.split('id="data">')[1].split('</script>')[0]).scene.life;

test('carrier choices preserve endpoints, ignore side branches and reverse along the same line',()=>{
  // Walks the guide has moved, and walks that take one of the two turns it is
  // for. The atlas decides how many there are: D34 moved the wall and the
  // roads, and a quarter of its errands have no way through any more.
  const moved={gate:[],wall:[]},meant={gate:[],wall:[]};
  let active=0,offered=0;
  for(let i=0;i<parcels.length;i++)for(let k=0;k<7;k++){
    const p=servicePath(network,i,k);
    const [provider]=k<5?parcels[i][14][k]:network.goods[k-5][i];
    if(provider>=0)offered++;
    if(!p.length)continue;
    active++;
    const passes=(...stops)=>stops.every(([u,v])=>p.slice(1,-1).some(([x,z])=>x===u&&z===v));
    if(passes([-224,623]))meant.wall.push([i,k]);
    if(passes([-711.5,-715.75],[-709.090339,-718.613941],[-580,-610],[-508.016997,-568.555241]))meant.gate.push([i,k]);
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
    moved[key].push([i,k]);
  }
  assert.equal(active,offered);
  assert.ok(meant.wall.length&&meant.gate.length);
  assert.deepEqual(moved,meant);
});

const verge=evidence('house-reader-verge-6c1eb0fe.json'),crossing=evidence('sacred-crossing.json');
const {inputs,trials}=record(crossing)??{};
// Other atlas studies can advance separately.
const dated=snapshot({made:'18 December',tool:evidence('sacred-crossing.mjs'),
  sources:()=>Object.fromEntries(Object.entries(inputs).filter(([path])=>path!=='docs/Reconstruction.html'))},verge,crossing);
test('western entry at both widths, with the wagon rechecked on the way back',dated,()=>{
  const fixed=record(verge).extra.filter(t=>t.site==='entry');
  const key=t=>[t.hz,t.radius,t.reverse,t.dir,t.offset];
  assert.equal(fixed.length,168);
  assert.equal(fixed.filter(t=>t.stalled).length,6);
  assert.deepEqual(trials.map(key),fixed.map(key));
  assert.equal(trials.filter(t=>t.checks.some(c=>c.blocked)).length,18);
  for(const t of trials){
    assert.equal(t.checks.length,2);
    assert.notEqual(t.checks[0].fromNorth,t.checks[1].fromNorth);
    assert.ok(t.clean&&t.min>.25&&t.finish<=.08&&t.turn>0&&t.turn<t.ticks);
    assert.deepEqual([t.spawn,t.air,t.contacts],[0,0,{}]);
  }
});
