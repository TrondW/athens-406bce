// Book Five: the winter hangs together, is played in every branch right after
// book four, and ends in a meeting that says different things to different men.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as four from '../src/game/pack-four.js';
import * as five from '../src/game/pack-five.js';
import {faults} from '../src/game/quests.js';
import {all,clashes} from '../src/game/packs.js';
import {quests as main} from '../src/game/story-acts.js';
import {people as mainPeople,scenes as mainScenes} from '../src/game/story-text.js';
import {hillScenes} from '../src/game/story-speech.js';
import {walks} from '../src/game/talk-script.js';
import {plugins,works} from '../src/life/plugins.js';
import {goods} from '../src/life/goods.js';
import {slot} from '../src/life/calendar.js';
import {count,remember,weigh} from '../src/life/grain/ending.js';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {heightAt} from '../src/world/athens_heightfield.js';
import {lifeHost} from './support/life-host.mjs';
globalThis.document??={activeElement:null};
const people={...mainPeople,...all.people},{quests,scenes,cast}=five,both=[...four.quests,...quests];
const words=o=>typeof o==='string'?[o]:o&&typeof o==='object'?Object.values(o).flatMap(words):[];
const S=five.spots;
test('the winter hangs together and clashes with nobody',()=>{
  assert.deepEqual(faults([...main,...both],{...hillScenes,...mainScenes,...four.scenes,...scenes}),[]);assert.deepEqual(clashes(),[]);assert.ok(quests.length>=7&&quests.length<=9);
  const deep=(o,f)=>{if(Array.isArray(o)&&typeof o[0]==='string'&&typeof o[1]==='string')f(o);if(o&&typeof o==='object')Object.values(o).forEach(x=>deep(x,f))};
  for(const [id,s] of Object.entries(scenes)){for(const w of s.who)assert.ok(people[w],id+' '+w);deep(s.beats,b=>assert.ok(s.who.includes(b[0]),id+': '+b[0]))}
  for(const c of cast)assert.ok(people[c.id]&&c.at.every(Number.isFinite)&&Number.isFinite(c.yaw),c.id);
  for(const l of five.later)assert.ok(scenes[l.scene]&&people[l.who]&&quests.some(q=>q.id===l.after));
  for(const q of quests){assert.ok(five.evidence[q.id]?.known.length&&five.evidence[q.id].ours,q.id);
    for(const s of q.steps){for(const i of [s.gives??[],s.takes??[],s.item??[]].flat())assert.ok(five.things[i]&&five.drawings[i],i);if(s.lesson)assert.ok(five.lessons[s.lesson],s.lesson);for(const g of Object.keys({...s.reward?.goods,...s.reward?.stash}))assert.ok(goods[g],g);if(s.do==='work')assert.ok(works[s.work],s.work)
      // Whoever is spoken to stands there while the step runs.
      if(s.do==='talk'){const who=scenes[s.scene].who.filter(w=>w!=='lykos'&&w!=='mikon');assert.ok(cast.some(c=>who.includes(c.id)&&c.with?.[0]===q.id),q.id+'/'+s.id)}}}
  for(const [id,l] of Object.entries(five.lessons))assert.ok(l.text.split(' ').length<=70&&l.source,id);
});
test('the words keep to the house style',()=>{
  const said=[...words(quests.map(q=>[q.title,q.tale,q.open?.map(c=>[c.text,c.title]),q.close?.map(c=>[c.text,c.title]),q.steps.map(s=>[s.task,s.where,s.note,s.prompt,s.again,s.meanwhile,s.jump?.card,s.leap?.card])])),...words(scenes),...words(five.things),...words(Object.values(five.lessons).map(l=>[l.title,l.text])),...Object.values(five.evidence).flatMap(e=>[e.ours,...e.known.map(k=>k[1])])].filter(Boolean);
  for(const t of said){assert.doesNotMatch(t,/[—–]|'|undefined/,t);assert.ok(t.length<=430,t)}
  const long=new Set();const deep=o=>{if(Array.isArray(o)&&o[0]==='lykos'&&o[1].split(' ').length>25)long.add(o[1]);if(o?.say&&!o.value&&/!/.test(o.say))long.add('! '+o.say);if(o&&typeof o==='object')Object.values(o).forEach(deep)};deep(scenes);assert.deepEqual([...long],[]);
});
function play(pick,{obols=60}={}){
  const g=lifeHost({plugins:[...plugins],works,quests:both.map(q=>({...q,needs:(q.needs??[]).filter(n=>n!=='bier')})),lessons:all.lessons,scenes:all.scenes}),{life,state}=g,Q=g.quests;life.begin();life.give({obols});life.s.slot=slot('Elaphebolion',30);
  for(let n=0;state.done.length<both.length;n++){
    assert.ok(n<900,'stuck at '+JSON.stringify(state.step)+' '+life.s.slot);Q.begin();const q=Q.active()[0];if(!q){life.dawn({quiet:true});life.give({obols:12});continue}
    const s=Q.step(q);if(q.id==='w-meet')life.notice({x:0,z:0,hour:12});
    if(s.do==='talk'){const w=[...walks(all.scenes[s.scene],state.flags)],i=pick(s.scene,w.length)%w.length;Object.assign(state.flags,w[i].flags);if(s.scene==='w-meet')g.meeting=w[i].said;assert.ok(Q.did('talk',s.scene))}
    else if(s.do==='choose')assert.ok(Q.did('choose',s.key,s.options[pick(s.key,s.options.length)%s.options.length].value));
    else if(s.do==='work'){if(s.work==='w-ration')state.flags['w:less']=['self','even','others'][pick('less',3)%3];assert.ok(Q.did('work',s.work,1))}
    else if(s.do==='life'){assert.ok(life.meets(s.want),q.id+'/'+s.id);assert.ok(Q.tick({x:s.at?.[0]??0,z:s.at?.[1]??0,hour:12}))}
    else if(['go','wait','stay'].includes(s.do))assert.ok(Q.tick({x:s.at[0],z:s.at[1],hour:s.hour??12,dt:s.seconds??0}),q.id+'/'+s.id);
    else assert.ok(Q.did(s.do,s.who??s.thing),q.id+'/'+s.id);
  }
  return g;
}
test('both books are played through in every branch, and the meeting remembers',t=>{
  const seen={},endings=new Set(),heard=new Set(),len=[];
  for(let k=0;k<80;k++){const g=play((id,n)=>Math.floor(k/[1,3,2,5,7,4,6,9][id.length%8]+id.length)%n);
    assert.ok(g.life.s.slot>=slot('Mounichion',24,1));for(const f of Object.keys(g.state.flags).filter(f=>/^(w:|end:)/.test(f)))(seen[f]??=new Set()).add(g.state.flags[f]);assert.ok(!g.state.items.some(i=>i.startsWith('w-')));
    const said=g.meeting.filter(b=>b.kind==='line').map(b=>b.text);assert.ok(said.length>=22,'too little to say: '+said.length);len.push(said.length);said.forEach(x=>heard.add(x));endings.add(said.join('|'))}
  t.diagnostic(endings.size+' different meetings of 80, '+Math.min(...len)+' to '+Math.max(...len)+' lines, '+heard.size+' heard; '+count().size+' written');t.diagnostic(JSON.stringify(Object.fromEntries(Object.entries(seen).map(([k,v])=>[k,[...v]]))));
  assert.ok(count().size>=60);assert.ok(endings.size>=50);for(const f of ['w:less','w:rope','w:word','w:grain','w:part','w:vote','w:stone','w:bowl'])assert.equal(seen[f]?.size,3,f);
});
test('the meeting weighs the house, the name and the deeds, and an empty save too',()=>{
  const e=weigh();assert.equal(e['end:gift'],'loaf');assert.equal(e['end:bad'],'none');
  assert.equal(weigh({flags:{'w:grain':'street'}})['end:gift'],'wreath');assert.equal(weigh({owns:true,name:{potters:90,harbour:70}})['end:gift'],'decree');assert.equal(weigh({flags:{'g:oar':'sworn','w:grain':'sell'}})['end:gift'],'stone');assert.equal(weigh({flags:{'w:grain':'sell'}})['end:bad'],'sell');
  const g=lifeHost({plugins:[...plugins],works});g.life.begin();remember(g.life);assert.ok(Object.keys(g.life.flags).filter(k=>k.startsWith('end:')).length===9);
  const w=[...walks(scenes['w-meet'],{...g.life.flags})][0].said;assert.ok(w.length>8);
});
test('everybody stands on open ground, and every way can be walked',async()=>{
  const {world}=await prepareWorld(),free=(x,z,r)=>{const y=heightAt(x,z);return y>.12&&!world.resolveCapsule(x,z,y,r,1.75,null).hitCount},wrong=[];
  for(const c of cast)if(!free(...c.at,.2))wrong.push(c.id+' '+c.at);
  const near=([x,z],name)=>{for(let i=0;i<24;i++){const a=i*2.39996,r=.4+1.8*(i/24);if(free(x+Math.cos(a)*r,z+Math.sin(a)*r,.35))return}wrong.push(name+' cannot be reached')};
  for(const q of quests)for(const s of q.steps){if(s.at)near(s.at,q.id+'/'+s.id);for(const o of s.options??[])near(o.at,s.key+' '+o.value);for(const j of [s.jump,s.leap])if(j&&!free(j.to[0],j.to[1],.4))wrong.push(q.id+'/'+s.id+' sets him down in something '+j.to)}
  const {Wayfinder}=await import('../src/ui/wayfinder.js'),way=new Wayfinder({ground:heightAt,blocked:(x,z,y)=>y<.12||world.resolveCapsule(x,z,y,.5,1.75,null).hitCount>0}),run=(a,b)=>{way.cell=2;const g=way.search(a,b);let r;do r=g.next();while(!r.done);return r.value?.reached};
  for(const q of quests)for(const s of q.steps)if(s.jump&&!run(s.jump.to,s.at))wrong.push(q.id+'/'+s.id+' leads nowhere');
  for(const [a,b] of [[S.lane,S.dip],[S.dip,S.tower],[S.tower,S.rope],[S.tower,S.dip],[S.shore,S.boat],[S.hill,S.place],[S.gate,S.wall],[S.wall,S.wall2],[S.barber,S.belt]])if(!run(a,b))wrong.push('no way from '+a+' to '+b);
  assert.deepEqual(wrong,[]);
});
const run=async(name,opts,hand,max=9000)=>{const g=lifeHost({plugins:[],works});let score;const C=await works[name](),w=new C(g.life,opts,s=>{score=s});w.begin();let n=0;for(;score===undefined&&n<max;n++){hand(w,n/60);w.update(1/60)}w.gone();assert.equal(w.down.size,0);return {score,sec:n/60,less:g.life.flags['w:less'],w}};
const hold=(w,n,on)=>on?w.hit(n):w.let(n),tap=(w,n)=>{w.hit(n);w.let(n)};
test('each work rewards care, survives clumsiness, and can be left',async t=>{
  // Dividing: a plan of who gets how much in each ten days.
  const divide=plan=>w=>{if(w.pour>0||w.done)return;const p=plan[w.n]??plan.at(-1),k=w.bowls.findIndex((b,i)=>b.give!==p[i]);if(k<0)return tap(w,'act');if(w.i!==k)return tap(w,'right');tap(w,w.bowls[k].give<p[k]?'up':'down')};
  for(const [n,p,less] of [['even',[[.5,.5,.5,.5,.5,.5]],'even'],['self',[[.25,.5,.5,.5,.5,.75],[.25,.75,.5,.5,.5,.5]],'self'],['others',[[1,.25,.5,.5,.25,.5]],'others']]){const r=await run('w-ration',{},divide(p));t.diagnostic('ration '+n+' '+r.score?.toFixed(2)+' '+r.less+' day '+r.w.day);assert.equal(r.less,less);assert.ok(r.score>=.3)}
  const greedy=await run('w-ration',{},divide([[1,1,1,1,1,1]]));t.diagnostic('ration greedy '+greedy.score.toFixed(2)+' day '+greedy.w.day);assert.ok(greedy.score<.3);
  const idle=await run('w-ration',{},(w,s)=>{if(!(w.pour>0))tap(w,'act')});assert.ok(idle.score>=.3,'pressing on is enough '+idle.score);
  const c=await run('w-chorus',{},(w,s)=>{if(w.mine&&!(w.rest>0)&&Math.floor(s*2)!==w.last){w.last=Math.floor(s*2);tap(w,w.steps[w.i])}});t.diagnostic('chorus careful '+c.score+' in '+c.sec.toFixed(0)+' s');assert.equal(c.score,1);
  const c2=await run('w-chorus',{},(w,s)=>{if(Math.floor(s*3)!==w.last){w.last=Math.floor(s*3);tap(w,'left')}});t.diagnostic('chorus only left '+c2.score.toFixed(2));assert.ok(c2.score<.8);
  const l=await run('w-lever',{},w=>hold(w,'act',w.v>.02));t.diagnostic('lever careful '+l.score.toFixed(2)+' in '+l.sec.toFixed(0)+' s');assert.ok(l.score>=.7&&l.sec<80);
  const l2=await run('w-lever',{},(w,s)=>hold(w,'act',Math.floor(s*3)%2===0),20000);t.diagnostic('lever hammered '+l2.score?.toFixed(2)+' in '+l2.sec.toFixed(0)+' s');assert.ok(l2.score>=.25,'he is never stuck');
  const steer=w=>{const goal=Math.max(-1,Math.min(1,-w.x*2-w.wind()*.35)),d=goal-w.lamp;hold(w,'right',d>.03);hold(w,'left',d<-.03)};
  const d=await run('g-lamp',{covered:true},w=>{steer(w);hold(w,'act',!w.looking)});t.diagnostic('covered lamp careful '+d.score?.toFixed(2)+' in '+d.sec.toFixed(0)+' s');assert.ok(d.score>=.6&&d.sec<90);
  const d2=await run('g-lamp',{covered:true},w=>{steer(w);hold(w,'act',true)});t.diagnostic('lamp never covered '+d2.score?.toFixed(2));assert.ok(d2.score<=.35&&d2.score>=.25);
  for(const k of ['w-ration','w-chorus','w-lever']){const C=await works[k](),g=lifeHost({plugins:[],works});let s='none';const w=new C(g.life,{},v=>s=v);w.begin();w.hit('act');w.key({code:'Escape',preventDefault(){}});assert.equal(s,null);assert.equal(w.down.size,0)}
});
