// No man of the garrison stands or walks in the bed of a stream.
import test from 'node:test';import assert from 'node:assert/strict';
import {ANCIENT_STREAMS,HISTORIC_GATES,THEMISTOCLEAN_WALL_RING} from '../src/city/athens_master_plan.js';
import {watchPosts} from '../src/living/watch-posts.js';
import {gatePosts} from '../src/living/folk-stages.js';
import {gates} from '../src/city/gate-leaves.js';
import {postOf,roundOf} from '../src/life/gates/index.js';

const open=['eridanos','ilissos'].map(id=>[id,ANCIENT_STREAMS[id]]); // the Great Drain is a covered one
/** Metres from the edge of the nearest open channel; below zero he stands in it. */
function dry(x,z){
  let least=Infinity;
  for(const [,{pts,width}] of open)for(let i=1;i<pts.length;i++){
    const [a,b]=pts[i-1],[c,d]=pts[i],t=Math.max(0,Math.min(1,((x-a)*(c-a)+(z-b)*(d-b))/((c-a)**2+(d-b)**2)));
    least=Math.min(least,Math.hypot(a+t*(c-a)-x,b+t*(d-b)-z)-width/2);
  }
  return least;
}
// The walled channel has a kerb, and a man needs room for his shield.
const EDGE=1.2;

test('no post of the garrison lies in a stream bed',()=>{
  const all=[...watchPosts,...gatePosts({who:{}}).filter(g=>g.when==='watch').flatMap(g=>g.people)];
  assert.ok(all.length>40,`${all.length} posts`);
  for(const p of all)assert.ok(dry(p.x,p.z)>EDGE,`the guard at ${p.x.toFixed(1)}, ${p.z.toFixed(1)} is ${dry(p.x,p.z).toFixed(2)} m from the water`);
  assert.ok(dry(-721,-749.5)<0,'the old post at the Sacred Gate was in the Eridanos');
});

test('no walk of a man who shuts a gate leads through a stream bed',()=>{
  let n=0;
  for(const g of gates)for(const o of g.openings)for(const l of o.leaves){
    const way=[g.world(...postOf(o,l)),...roundOf(g,o,l)];n++;
    for(let i=1;i<way.length;i++)for(let k=0;k<=8;k++){
      const x=way[i-1][0]+(way[i][0]-way[i-1][0])*k/8,z=way[i-1][1]+(way[i][1]-way[i-1][1])*k/8;
      assert.ok(dry(x,z)>.5,`${g.id}: ${dry(x,z).toFixed(2)} m from the water at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    }
  }
  assert.ok(n>=HISTORIC_GATES.length,`${n} leaves`);
});

test('the two men outside the Sacred Gate stand on either side of the road and leave it free',()=>{
  const at=THEMISTOCLEAN_WALL_RING[HISTORIC_GATES.find(g=>g.id==='sacred').idx],near=watchPosts.filter(p=>Math.hypot(p.x-at[0],p.z-at[1])<20);
  assert.equal(near.length,2);assert.ok(Math.hypot(near[0].x-near[1].x,near[0].z-near[1].z)>7.5);
});
