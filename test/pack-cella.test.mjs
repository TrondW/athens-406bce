// The errand of the golden lamp: it can be played in every branch, its places are where the things stand, and nobody
// is ever shut in behind the rope.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as pack from '../src/game/pack-cella.js';
import {all,clashes} from '../src/game/packs.js';
import {faults} from '../src/game/quests.js';
import {walks} from '../src/game/talk-script.js';
import {plugins} from '../src/life/plugins.js';
import {lifeHost} from './support/life-host.mjs';
import {erechtheionBase,erechtheionFrame,erechtheionPlan} from '../src/arch/erechtheion-plan.js';
import {leafEnds} from '../src/arch/erechtheion-image.js';
import {lampFlame} from '../src/core/cella-light.js';
import {templeRope} from '../src/core/temple-rope.js';
import {prepareWorld} from '../tools/city-geometry.mjs';
const {quests,scenes,spots}=pack,q=quests[0],F=erechtheionFrame(),plan=erechtheionPlan();
const words=o=>typeof o==='string'?[o]:o&&typeof o==='object'?Object.values(o).flatMap(words):[];

test('the errand hangs together, clashes with nobody and keeps to the house style',()=>{
  assert.deepEqual(clashes(),[]);assert.deepEqual(faults(quests,scenes),[]);
  for(const s of Object.values(scenes))for(const p of s.who)assert.ok(p==='lykos'||all.people[p],p);
  const l=pack.lessons[q.lesson];assert.ok(l.text.split(/\s+/).length<=70&&l.source&&l.sure);
  assert.ok(pack.evidence[q.id].known.every(k=>k.length===3&&k[2])&&pack.evidence[q.id].ours);
  for(const t of [...words(quests),...words(scenes),...words(pack.lessons),...words(pack.things),...words(pack.evidence)])assert.doesNotMatch(t,/—|'|undefined/,t);
});
test('every branch comes to its end',()=>{
  const seen=new Set();
  for(let k=0;k<12;k++){
    const {state,quests:Q}=lifeHost({plugins,quests});assert.ok(Q.start(q.id));let n=0;
    while(!Q.done(q.id)){assert.ok(++n<9);const s=Q.step(q.id);
      if(s.do==='talk'){const w=[...walks(scenes[s.scene],state.flags)];Object.assign(state.flags,w[k%w.length].flags);assert.ok(Q.did('talk',s.scene))}
      else assert.ok(Q.did(s.do,s.thing),s.id)}
    assert.deepEqual(state.items,[]);seen.add(state.flags.cella)}
  assert.equal(seen.size,3);
});
test('the jars, the lamp and the woman by the rope are where the errand says, and he can stand there',async()=>{
  const {world}=await prepareWorld(),base=erechtheionBase(),free=([x,z],y)=>!world.resolveCapsule(x,z,y,.3,1.75,null).hitCount;
  assert.ok(free(spots.syeris,base));assert.ok(free(spots.lamp,base+plan.room.floor));
  const [u,v]=F.local(...spots.lamp);assert.ok(Math.hypot(u-lampFlame[0],v-lampFlame[2])<1.2);
  assert.ok(F.local(...spots.syeris)[1]>plan.room.face+.3,'she stands in the porch');
  const j=F.local(...spots.jars);assert.ok(j[1]<plan.west.front-.3&&j[1]>plan.west.back);
  let near=false;for(let a=0;a<16;a++)near||=free([spots.jars[0]+Math.cos(a*Math.PI/8)*.9,spots.jars[1]+Math.sin(a*Math.PI/8)*.9],base+plan.west.floor);assert.ok(near,'one can come up to the jars');
  // While the rope is taken down nothing of it is left in the way.
  const [a]=leafEnds(plan),mid=F.world(0,a[1]);templeRope.set(true);assert.ok(free(mid,base+plan.room.floor));templeRope.set(false);assert.ok(!free(mid,base+plan.room.floor));
});
