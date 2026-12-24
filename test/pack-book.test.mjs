// The five matters in which knowledge decides: they hang together, can be played
// in every branch, open to him who knows, and stand on ground one can walk.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as pack from '../src/game/pack-book.js';
import {all,clashes} from '../src/game/packs.js';
import {faults} from '../src/game/quests.js';
import {walks} from '../src/game/talk-script.js';
import {people as mainPeople} from '../src/game/story-text.js';
import {plugins} from '../src/life/plugins.js';
import {goods} from '../src/life/goods.js';
import {areas,fetchArea} from '../src/data/learn/index.js';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {heightAt} from '../src/world/athens_heightfield.js';
import {lifeHost} from './support/life-host.mjs';
const mods=await Promise.all(areas.map(a=>fetchArea(a.id))),byKey=new Map(mods.flatMap(m=>Object.values(m.places).flat()).map(s=>[s.key,s]));
const words=o=>typeof o==='string'?[o]:o&&typeof o==='object'?Object.values(o).flatMap(words):[],{quests,scenes,cast}=pack;

test('the five matters hang together and clash with nobody',()=>{
  assert.equal(quests.length,5);assert.deepEqual(clashes(),[]);assert.deepEqual(faults(quests,scenes),[]);
  for(const [id,s] of Object.entries(scenes)){for(const p of s.who)assert.ok({...mainPeople,...all.people}[p],id+' '+p);for(const w of walks(s))for(const b of w.said)if(b.who)assert.ok(s.who.includes(b.who),id+' '+b.who)}
  for(const q of quests){assert.ok(pack.evidence[q.id]?.known.every(k=>k.length===3&&k[2])&&pack.evidence[q.id].ours,q.id);assert.ok(pack.lessons[q.lesson],q.id);
    // Each turns on at least one thing he has to have understood, and stands where the thing is.
    const need=q.steps.filter(s=>s.do==='life'&&s.want.known);assert.ok(need.length,q.id);for(const s of need){const spot=byKey.get(s.want.known);assert.ok(spot,s.want.known);assert.ok(Math.hypot(spot.from[0]-s.at[0],spot.from[1]-s.at[1])<1,s.want.known)}
    for(const s of q.steps)for(const i of [s.gives??[],s.takes??[],s.item??[]].flat())assert.ok(pack.things[i]&&pack.drawings[i],i);for(const g of Object.keys(q.reward.goods??{}))assert.ok(goods[g],g);
    assert.ok(pack.asks.some(a=>a.side===q.id&&scenes[a.scene]))}
  for(const l of pack.later)assert.ok(scenes[l.scene]&&quests.some(q=>q.id===l.after));
});
test('the words keep to the house style',()=>{
  for(const [id,l] of Object.entries(pack.lessons))assert.ok(l.text.split(' ').length<=70&&l.source,id);
  for(const t of [...words(quests.map(q=>[q.title,q.tale,q.steps.map(s=>[s.task,s.where,s.note,s.prompt])])),...words(scenes),...words(pack.lessons),...words(pack.things)]){assert.doesNotMatch(t,/—|'|undefined/,t);assert.ok(t.length<=430,t)}
  for(const q of quests)for(const s of q.steps)assert.doesNotMatch([s.task,s.where,s.note].join(' '),/!/);
});
test('every branch comes to its end, and whoever knows already need not go',()=>{
  const seen={};
  for(let k=0;k<40;k++)for(const q of quests){
    const {life,state,quests:Q}=lifeHost({plugins,quests}),known=k%2===0,need=q.steps.filter(s=>s.want?.known).map(s=>s.want.known);life.begin?.();if(known)for(const n of need)life.s.book[n]=1;
    assert.ok(Q.start(q.id));let n=0,looked=0;
    while(!Q.done(q.id)){assert.ok(++n<30,q.id+' stuck '+JSON.stringify(state.step));const s=Q.step(q.id);
      if(s.do==='talk'){const w=[...walks(scenes[s.scene],state.flags)];Object.assign(state.flags,w[(k>>1)%w.length].flags);assert.ok(Q.did('talk',s.scene))}
      else if(s.do==='life'){if(!known){assert.equal(Q.tick({x:0,z:0,hour:12}),false,q.id+' passes without knowing');life.s.book[s.want.known]=1;looked++}assert.ok(Q.tick({x:0,z:0,hour:12}))}
      else assert.ok(Q.did(s.do,s.thing),q.id+' '+s.id)}
    assert.equal(looked,known?0:need.length);assert.deepEqual(state.items,[],q.id);for(const f in state.flags)(seen[f]??=new Set()).add(state.flags[f])}
  for(const f of ['bLaw','bLean','bJar','bTribe','bChild'])assert.equal(seen[f]?.size,3,f);
});
test('everybody stands on open ground, clear of the others',async()=>{
  const {world}=await prepareWorld(),free=(x,z)=>{const y=heightAt(x,z);return y>.16&&!world.resolveCapsule(x,z,y,.3,1.75,null).hitCount};
  for(const c of cast){assert.ok(free(...c.at),c.id+' '+c.at);for(const o of all.cast)if(o.id!==c.id&&Array.isArray(o.at)&&!(o.with&&c.with))assert.ok(Math.hypot(o.at[0]-c.at[0],o.at[1]-c.at[1])>1.05,c.id+' '+o.id)}
  for(const q of quests)for(const s of q.steps)if(s.at){let ok=false;for(let i=0;i<16&&!ok;i++)for(const r of [0,1.2,2])ok||=free(s.at[0]+Math.cos(i*Math.PI/8)*r,s.at[1]+Math.sin(i*Math.PI/8)*r);assert.ok(ok,q.id+' '+s.id)}
});
