// Books two and three: "The House Next Door" and "The Chorus Is One Short".
import test from 'node:test';
import assert from 'node:assert/strict';
import * as two from '../src/game/pack-two.js';
import * as three from '../src/game/pack-three.js';
import {all,clashes} from '../src/game/packs.js';
import {faults,holds} from '../src/game/quests.js';
import {walks} from '../src/game/talk-script.js';
import {quests as story} from '../src/game/story-acts.js';
import {people as names} from '../src/game/story-text.js';
import {fresh} from '../src/game/save.js';
import {works,plugins} from '../src/life/plugins.js';
import {slot} from '../src/life/calendar.js';
import {cases,cards,brought} from '../src/life/court/case.js';
import {Contest,HAND} from '../src/life/court/contest.js';
import {court,courtYaw,benches} from '../src/life/court/place.js';
import {lifeHost} from './support/life-host.mjs';

const packs=[two,three],quests=packs.flatMap(p=>p.quests),scenes={...two.scenes,...three.scenes},people={...names,...all.people},cast=packs.flatMap(p=>p.cast),later=packs.flatMap(p=>p.later),lessons={...two.lessons,...three.lessons},evidence={...two.evidence,...three.evidence};
const walkAll=beats=>beats.flatMap(b=>Array.isArray(b)?[]:[b,...walkAll(b.then??[]),...walkAll(b.else??[]),...(b.options??[]).flatMap(o=>walkAll(o.then??[]))]);
const words=o=>typeof o==='string'?[o]:Array.isArray(o)?o.flatMap(words):o&&typeof o==='object'?Object.values(o).flatMap(words):[];
const flagsMade={};for(const s of Object.values(scenes))for(const b of walkAll(s.beats))if(b.choose)flagsMade[b.choose]=b.options.map(o=>o.value);for(const q of quests)for(const s of q.steps)if(s.do==='choose')flagsMade[s.key]=s.options.map(o=>o.value);
Object.assign(flagsMade,{'b2:table':['fair','even'],'b2:said':['was','free'],'b2:verdict':['won','lost'],'b3:look':['sail','blue','bare'],'b3:place':['fourth','fifth'],'b3:jug':['won','lost']});

test('fourteen missions hang together, and nothing is called by a name already taken',()=>{
  assert.equal(two.quests.length,7);assert.equal(three.quests.length,7);assert.deepEqual(clashes(),[]);assert.deepEqual(faults([...story,...all.quests],{...all.scenes,...Object.fromEntries(story.flatMap(q=>q.steps.map(s=>[s.scene,{beats:[],who:[]}])))}).filter(f=>/b[23]-/.test(f)),[]);
  let last=0;for(const q of quests){const n=slot(...q.when.day);assert.ok(n>=last,q.id+' comes too early');last=n;assert.ok(evidence[q.id]?.known.length&&evidence[q.id].ours,q.id+' does not say what is known');assert.ok(q.steps.some(s=>lessons[s.lesson]),q.id+' teaches nothing');
    assert.equal(new Set(q.steps.map(s=>s.id)).size,q.steps.length,q.id);
    for(const s of q.steps){if(s.do==='work')assert.ok(works[s.work],s.work);if(s.lesson)assert.ok(lessons[s.lesson],s.lesson);for(const i of [s.gives??[],s.takes??[]].flat())assert.ok(all.things[i]&&all.drawings[i],i);assert.ok(s.task&&s.where,q.id+' '+s.id)}}
});
test('every conversation ends, and only people who are there speak',()=>{
  for(const [id,s] of Object.entries(scenes)){for(const w of s.who)assert.ok(people[w],id+' has '+w);let n=0;for(const w of walks(s)){n++;for(const b of w.said){if(b.who)assert.ok(s.who.includes(b.who),id+': '+b.who);if(b.shot&&!['wide','two','over'].includes(b.shot))assert.ok(s.who.includes(b.shot),id+' looks at '+b.shot)}}assert.ok(n)}
  for(const l of later)assert.ok(scenes[l.scene]&&people[l.who]);
});
test('whoever speaks in a scene has a place in it',()=>{
  const quest=new Map(quests.map(q=>[q.id,q]));
  for(const q of quests)q.steps.forEach((s,i)=>{if(s.do!=='talk')return;for(const who of scenes[s.scene].who.filter(w=>w!=='lykos')){
    const here=cast.filter(c=>c.id===who&&c.with?.[0]===q.id&&q.steps.findIndex(x=>x.id===c.with[1])<=i&&q.steps.findIndex(x=>x.id===c.with[2])>=i);
    // Someone who is there only after some choices may speak only after the same ones.
    if(!here.some(c=>!c.only)){const conds=walkAll(scenes[s.scene].beats).filter(b=>b.if&&[...(b.then??[]),...(b.else??[])].some(x=>Array.isArray(x)&&x[0]===who));assert.ok(here.length&&conds.length,q.id+'/'+s.id+': '+who+' stands nowhere')}
    for(const c of here)assert.ok(Math.hypot(c.at[0]-s.at[0],c.at[1]-s.at[1])<7.5,s.scene+': '+who+' is '+Math.hypot(c.at[0]-s.at[0],c.at[1]-s.at[1]).toFixed(1)+' m away')}});
  for(const c of cast)if(c.with){const q=quest.get(c.with[0]);assert.ok(q&&q.steps.some(s=>s.id===c.with[1])&&q.steps.some(s=>s.id===c.with[2]),c.id)}
});
test('a choice comes back in other people’s mouths',t=>{
  const back={};for(const [id,s] of Object.entries(scenes)){const own=new Set(walkAll(s.beats).filter(b=>b.choose).map(b=>b.choose));for(const b of walkAll(s.beats))if(b.if)for(const k of Object.keys(b.if))if(!own.has(k))(back[k]??=new Set()).add(id)}
  for(const [k,v] of Object.entries(flagsMade)){for(const s of Object.values(scenes))for(const b of walkAll(s.beats))if(b.if?.[k])for(const x of [b.if[k]].flat())assert.ok(v.includes(x),k+' is never '+x)}
  t.diagnostic(Object.keys(flagsMade).map(k=>k+' '+(back[k]?.size??0)).join(', '));
  for(const k of Object.keys(flagsMade).filter(k=>k.startsWith('b2:')))assert.ok((back[k]?.size??0)>=3,k+' is remembered '+(back[k]?.size??0)+' times');
});
test('the words are plain: no dashes, no straight quotes, nothing too long',()=>{
  const list=words([packs.map(p=>[Object.values(p.scenes).flatMap(s=>s.beats),p.quests.map(q=>[q.title,q.tale,q.open,q.close,q.steps.map(s=>[s.task,s.where,s.note,s.prompt,s.again,s.meanwhile,s.jump?.card])]),p.evidence,p.lessons,Object.values(p.things)]),cases,cards]);
  for(const t of list){assert.ok(!/[—–'"](?!\d)|undefined/.test(t)||/\d[–]\d/.test(t)&&!/[—'"]/.test(t),t);assert.ok(t.length<=330,t.length+' '+t)}
  for(const l of Object.values(lessons))assert.ok(l.title&&l.text&&l.source&&['attested','inferred','disputed'].includes(l.sure),l.title);
});
test('the court stands where the city has built it',async()=>{
  const {cityPlan}=await import('../src/city/city-plan.js'),{sitePoint}=await import('../src/city/lost-sites.js'),s=cityPlan().sites.find(s=>s.id==='lost-lawcourt');
  for(const [u,v] of [[9,8.2],[1,1],[17,14],[9,17]]){const a=sitePoint(s,u,v),b=court(u,v);assert.ok(Math.hypot(a[0]-b[0],a[1]-b[1])<.02,u+','+v)}assert.ok(Math.abs(s.yaw-courtYaw)<1e-6);assert.ok(benches().length>120);
});
const play=(name,flags,pick)=>{const g=new Contest(cases[name],{flags});while(g.phase==='hear'){if(pick.tie?.(g.claim))g.tie();g.go()}if(g.phase==='pick')g.take(pick.hand?.(g.pool)??g.pool.slice(0,HAND));while(g.phase==='speak'){const o=g.options();assert.ok(o.length>=3);assert.ok(g.play((pick.say(o,g.ask)??o[0]).id))}return g};
const worth=(o,a)=>o.plain?o.plain.points:o.card.fits[a.id]?.[0]??-5,best=(o,a)=>o.toSorted((x,y)=>worth(y,a)-worth(x,a))[0],worst=(o,a)=>o.toSorted((x,y)=>worth(x,a)-worth(y,a))[0];
test('the court can be won in many ways, and lost',t=>{
  const seen=new Map();let seed=1,won=0;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
  for(let i=0;i<4000;i++){const g=play('court',{'b2:karion':i%2?'speak':'rest','b2:cloak':i%3?'own':'lent'},{tie:()=>rnd()<.4,hand:p=>p.toSorted(()=>rnd()-.5).slice(0,HAND),say:o=>o[Math.floor(rnd()*o.length)]}),r=g.result();assert.ok(r.votes+r.against===201&&r.votes>30&&r.votes<189);assert.ok(['won','lost'].includes(r.flags['b2:verdict'])&&['was','free'].includes(r.flags['b2:said']));if(r.won){won++;seen.set(g.played.map(p=>p[1]).join(),1)}}
  t.diagnostic('played at random: won '+(won/40).toFixed(0)+' in a hundred, '+seen.size+' different ways');assert.ok(won>600&&won<2400&&seen.size>200);
  for(const k of ['speak','rest']){assert.ok(play('court',{'b2:karion':k},{tie:c=>c.false,say:best}).result().won);assert.ok(!play('court',{'b2:karion':k},{say:worst}).result().won);
    assert.ok(play('court',{'b2:karion':k},{say:(o,a)=>best(o.filter(x=>x.plain),a)}).result().won,'without witnesses')}
  // Neither the first nor always the same button is the answer.
  for(let i=0;i<3;i++)assert.ok(!play('court',{},{say:o=>o[i]}).result().won,'button '+i);
  assert.equal(play('table',{},{say:best}).result().flags['b2:table'],'fair');assert.equal(play('table',{},{say:worst}).result().flags['b2:table'],'even');
});
test('water: the clerk stops the jar for a law and a witness, and time is never the death of a sentence',()=>{
  const g=new Contest(cases.court,{});while(g.phase==='hear')g.go();if(g.phase==='pick')g.take(['list','moschion','simias','decree','sponge']);const w=g.water;g.drip(20);assert.equal(g.water,w-20);g.drip(1e4);assert.equal(g.water,4);const long=g.options().find(o=>o.plain).cost;assert.ok(g.cost(cards.list)<long/3&&g.cost(cards.moschion)<long/3);const r=g.play('plain0');assert.ok(r.dry&&r.over);assert.ok(g.result().votes);
});
export {play,best,worst,quests,scenes};

// ---- every way through, played without a page ----
const {Steps,Chain,Costumes,Jugs}=await (async()=>{const o={};for(const k of ['Steps','Chain','Costumes','Jugs'])o[k]=await works[k]();return o})();
const live=(n)=>{let s=n*7919+101;for(let i=0;i<5;i++)s=(s*16807)%2147483647;return ()=>(s=(s*16807)%2147483647)/2147483647};
/** Hands that do what they should (skill 1) or hardly ever (0). Returns the score. */
function hands(W,life,opts,skill,seed=7){
  const rnd=live(seed);let score,over=false;const j=new W(life,opts,s=>{score=s;over=true});j.begin?.();const dt=1/60;let press=null;
  for(let n=0;n<60*400&&!over;n++){
    if(j instanceof Chain&&!j.done){const come=j.phase==='come',u=come?j.u:j.v,take=j.dir>0?'left':'right',give=j.dir>0?'right':'left';if(j.spark&&j.spark.t>.5&&rnd()<skill*.2){j.hit('act');j.let('act')}else if(u>(skill>.5?.8:.8)&&rnd()<.02+.3*skill){const k=come?take:give;j.hit(k);j.let(k)}else if(rnd()<(1-skill)*.03){j.hit(take);j.let(take)}}
    if(j instanceof Steps&&!j.done){if(j.mode==='echo'){if(j.phase==='you'&&n%14===0){const L=(j.i,j.j),want=[['down','left','right'],['left','right','up','right'],['up','right','left','down'],['down','right','left','right','up'],['left','up','right','left','right','down']][j.i][L];const k=skill>.5||j.tries>2?want:(j.tries=(j.tries??0)+1,'up');j.hit(k);j.let(k)}}
      else{const o=j.list.find(o=>!o.done);if(o&&Math.abs(o.t-j.at)<.012&&rnd()<skill){j.hit(o.key);j.let(o.key)}}}
    if(j instanceof Jugs&&!j.done){const [a,b]=j.level,away=j.face&&skill>.5;away?j.hit('down'):j.let('down');if(!away&&j.air>(press?.12:.6)&&j.tilt<(skill>.5?(a+b)/2:2)){press=true;j.hit('act')}else{press=j.air>.12&&j.tilt>=(a+b)/2;j.let('act')}}
    j.update(dt);
  }
  if(j instanceof Costumes){if(skill>.5)Object.assign(j.pick,{cloth:['sail','blue','bare'][seed%3],head:seed%3===1?'weed':'blade',hand:'lath',mark:'eyes'});j.show();j.done()}
  j.gone?.();assert.ok(over,W.name+' never ends');assert.equal(j.down?.size??0,0);return score;
}
const host=()=>lifeHost({quests:[{id:'bier',title:'',steps:[]},...quests],plugins:plugins.filter(p=>p.id==='sets'),works,lessons:new Map(Object.entries(lessons))});
test('the works can be done well, badly and given up, and let go of every key',t=>{
  const said=[];for(const [W,o,need] of [[Chain,{kind:'brick'},.25],[Chain,{kind:'water'},.2],[Chain,{kind:'fire'},.15],[Steps,{mode:'echo'},.25],[Steps,{mode:'rehearse'},.3],[Steps,{mode:'perform'},0],[Costumes,{},.34],[Jugs,{},0]]){
    for(const calm of [false,true]){const {life}=host();life.host.settings.calm=calm;const good=hands(W,life,o,1),bad=hands(W,life,o,.1);said.push(W.name+(o.kind??o.mode??'')+' '+good.toFixed(2)+'/'+bad.toFixed(2));assert.ok(good>=Math.max(need*1.8,.5),W.name+JSON.stringify(o)+' '+good);assert.ok(bad<=good+.01,W.name+JSON.stringify(o)+good+' '+bad)}
    const {life}=host();let r=1;const j=new W(life,o,s=>{r=s});j.begin?.();j.update?.(.016);j.key({code:'Escape',preventDefault(){}});assert.equal(r,null);j.gone?.()}
  t.diagnostic(said.join(', '));
});
test('both books can be played through in every main branch, with nothing but a week’s money',async t=>{
  const seen=new Set(),ends=new Set();let runs=0;
  for(let n=0;n<48;n++){
    const g=host(),{host:H,life,quests:Q,state}=g,rnd=live(n*37+5);state.done.push('bier');life.begin();life.s.obols=60;life.s.slot=slot('Maimakterion',12);Q.begin();
    let guard=0;while(guard++<900&&!Q.done('b3-door')){
      const q=Q.active()[0];if(!q){life.purse.earn(15,'work');life.dawn();continue}
      const s=Q.step(q);if(s.at)g.go(...s.at);
      if(s.do==='talk'){const all=[...walks(scenes[s.scene],state.flags)],w=all[Math.floor(rnd()*all.length)];Object.assign(state.flags,w.flags);for(const b of w.said)assert.ok(b.kind||b.who);Q.did('talk',s.scene)}
      else if(s.do==='choose'){const o=s.options[Math.floor(rnd()*s.options.length)];state.flags[s.key]=o.value;Q.did('choose',s.key,o.value)}
      else if(s.do==='find'||s.do==='carry'){assert.ok(s.do==='find'||state.items.includes(s.item),s.id);Q.did(s.do,s.thing)}
      else if(s.do==='trail')Q.did('trail',s.who);else if(s.do==='go'||s.do==='stay')Q.advance(q);
      else if(s.do==='work'){let score;if(s.work==='Court'){const c=play(s.with.case,state.flags,{tie:()=>rnd()<.5,say:rnd()<.5?best:o=>o[Math.floor(rnd()*o.length)]}),r=c.result();Object.assign(state.flags,r.flags);score=1}else{const W={Steps,Chain,Costumes,Jugs}[s.work];score=hands(W,life,s.with??{},n%2?1:.35,n+3);if(score<(s.need??0))score=hands(W,life,s.with??{},1,n+3)}assert.ok(Q.did('work',s.work,score),q.id+'/'+s.id+' '+score)}
      else assert.fail('nobody can do '+s.do);
    }
    assert.ok(Q.done('b3-door'),'stuck in '+Q.active().map(q=>q.id+'/'+Q.step(q)?.id));runs++;ends.add([state.flags['b2:verdict'],state.flags['b3:timokles'],state.flags['b3:place'],state.flags['b3:sea']].join());
    for(const [k,v] of Object.entries(state.flags))if(/^b[23]:/.test(k))seen.add(k+'='+v);
    assert.deepEqual(state.items.filter(i=>/^b[23]/.test(i)),['b2list','b3salt'].filter(i=>state.items.includes(i)));assert.ok(life.s.debts.length===0);
    if(n===0)t.diagnostic('names '+JSON.stringify(life.s.name)+', '+life.s.lessons.length+' lessons, day '+life.s.slot);
  }
  for(const [k,v] of Object.entries(flagsMade))for(const x of v)assert.ok(seen.has(k+'='+x),k+'='+x+' never happened');
  t.diagnostic(runs+' runs, '+ends.size+' different ends');
});
test('everybody stands on open ground, and every place can be reached',async()=>{
  const {prepareWorld}=await import('../tools/city-geometry.mjs'),{heightAt}=await import('../src/world/athens_heightfield.js'),{world}=await prepareWorld(),free=(x,z,r)=>!world.resolveCapsule(x,z,heightAt(x,z),r,1.75,null).hitCount,wrong=[];
  const {way}=three,{lines,dancers,stage}=await import('../src/life/sets/index.js');
  for(const c of cast)if(!free(...c.at,.2))wrong.push(c.id+' '+(c.with??[c.after]).join('/')+' '+c.at);
  for(const q of quests)for(const s of q.steps)for(const a of [s.at,...(s.options??[]).map(o=>o.at),s.jump?.to].filter(Boolean)){
    // One stands beside a thing, not in it: a free place within reach is enough, unless he is set down there.
    if(a.length>2?!free(a[0],a[1],.35):!Array.from({length:24},(_,i)=>[a[0]+Math.cos(i*.785)*(.4+.35*(i>>3)),a[1]+Math.sin(i*.785)*(.4+.35*(i>>3))]).some(p=>free(...p,.35)))wrong.push(q.id+'/'+s.id+' '+a);
  }
  for(let i=1;i<way.length;i++){const [a,b]=[way[i-1],way[i]],l=Math.hypot(b[0]-a[0],b[1]-a[1]);for(let d=0;d<l;d+=.5)if(!free(a[0]+(b[0]-a[0])*d/l,a[1]+(b[1]-a[1])*d/l,.25)){wrong.push('the boy walks into something at '+(a[0]+(b[0]-a[0])*d/l).toFixed(1)+','+(a[1]+(b[1]-a[1])*d/l).toFixed(1));break}}
  for(const [k,l] of Object.entries(lines))for(const p of l)if(!free(...p,.2))wrong.push('line '+k+' '+p);for(const d of dancers)if(!free(...stage(d.u,d.v),.2))wrong.push('dancer '+[d.u,d.v]);
  assert.deepEqual(wrong,[]);
});
test('the stage comes with the step and goes with it, and leaves the town as it was',async()=>{
  const {sets,stage}=await import('../src/life/sets/index.js'),{temple}=await import('../src/life/sets/blaze.js'),every=eye=>['the town'],town={everyone:every,people:[]};
  globalThis.__FOLK={life:town};
  const folk=null,boxes=[],added=[];let hour=3.3;const state={step:{},done:[],flags:{},items:[]},byId=new Map(quests.map(q=>[q.id,q]));
  const Q={state,byId,done:id=>state.done.includes(id),step:q=>q.steps[state.step[q.id]],active:()=>Object.keys(state.step).map(k=>byId.get(k))};
  const life={on:true,host:{world:{},ground:()=>100,hour:()=>hour,setHour:h=>{hour=h},quests:Q,cast:{folk},collision:{addOBB:b=>boxes.push(b)},engine:{addWorld:g=>added.push(g)},folk:[],xp:{walker:{worldPos:{x:-610,y:0,z:-775}}},still:()=>false}};
  const settle=async p=>{for(let i=0;i<14;i++){sets.notice(p,life);await new Promise(r=>setTimeout(r,8))}};
  sets.start(life);await settle({x:0,z:0});assert.equal(sets.up.size,0);assert.equal(town.everyone,every);assert.equal(boxes.length,0);
  state.step={'b2-temple':3};await settle({x:temple.x-18,z:temple.z});assert.ok(sets.up.has('top')&&sets.blaze.on);assert.ok(boxes.every(b=>!b.isPassable()));for(let i=0;i<30;i++)sets.update(.05,life);assert.ok(sets.blaze.glow.material.uniforms.k.value>=0);
  hour=4.1;sets.notice({x:temple.x-18,z:temple.z},life);assert.ok(hour<3.4,'the night waits');
  state.step['b2-temple']=12;hour=6.6;await settle({x:temple.x-18,z:temple.z});assert.ok(sets.up.has('dawn')&&!sets.up.has('top'));assert.ok(sets.blaze.states[2].visible&&hour===6.6);
  state.done.push('b2-temple');state.step={};await settle({x:temple.x-18,z:temple.z});assert.equal(sets.up.size,0);assert.ok(!sets.blaze.on&&boxes.every(b=>b.isPassable()));assert.deepEqual(town.everyone(),['the town']);
  state.step={'b3-lenaia':2};const [x,z]=stage(0,3);await settle({x,z});assert.ok(sets.crowd('chorus'));sets.stop(life);assert.equal(sets.up.size,0);delete globalThis.__FOLK;
});

test('three real doors in the potters’ street, and the way leads to one of them',async()=>{
  const {doorAudit}=await import('../pipeline/door-audit.mjs'),{hinges,asides}=await import('../src/game/story-text.js'),{spots}=await import('../src/game/story-acts.js');
  const {doors}=await doorAudit(),real=spots.doors.map(([x,z])=>doors.filter(d=>d.kind==='front').map(d=>[Math.hypot(d.x-x,d.z-z),d.id]).sort((a,b)=>a[0]-b[0])[0]);
  for(const r of real)assert.ok(r[0]<.9,r.join());assert.equal(new Set(real.map(r=>r[1])).size,3);
  assert.deepEqual(spots.lane,spots.doors[0]);assert.equal(hinges.length,3);assert.ok(!hinges[0].right&&hinges[1].right&&asides.swears);
});
test('her kiln is cold until the wood is carried, and he sleeps by the neighbour’s before that',async()=>{
  const K=await import('../src/game/story-kiln.js'),Y=await import('../src/city/kerameikos-yard.js'),{quests}=await import('../src/game/story-acts.js');
  for(const [i,p] of [[1,K.hers],[2,K.next]]){const q=Y.yardPoint(Y.kilns[i].u,Y.kilns[i].v);assert.ok(Math.hypot(q[0]-p[0],q[1]-p[1])<.05)}
  const steps=quests.find(q=>q.id==='hinge').steps.map(s=>s.id),at=id=>({done:()=>false,step:()=>({id})});
  assert.deepEqual(steps.filter(id=>K.fired(at(id))),['night','sleep','morning']);
  assert.equal(K.warm(at('wood')).where,'neighbour');assert.equal(K.warm({done:()=>true,step:()=>null}).where,'kiln');
  const fire={name:'kerameikos-kiln-1:fire',layers:{mask:1}},body={name:'kerameikos-kiln-brick',layers:{mask:1}},calls=[],crackle={at:[-641.4,-822.2,0],when:()=>true};
  const k=new K.ColdKiln({worldRoot:{getObjectByName:()=>({children:[fire,body]})},nightLights:{quench:(...a)=>calls.push(a[3])}},{_scape:{fires:[crackle]}});
  k.update(1,true);assert.deepEqual([fire.visible,fire.layers.mask,body.layers.mask,crackle.when()],[false,0,1,false]);
  k.update(1,false);assert.deepEqual([fire.visible,fire.layers.mask,crackle.when()],[true,1,true]);assert.deepEqual(calls,[true,false]);
});
test('every step that leads through the city wall has something to say when the gates are shut',async()=>{
  const {inside,shut}=await import('../src/life/hud/gates.js'),{quests}=await import('../src/game/story-acts.js'),P=await import('../src/game/pack-two.js'),T=await import('../src/game/pack-three.js');
  const list=[];
  for(const q of [...quests.filter(q=>q.act===2||q.act===3),...P.quests,...T.quests]){let was=true;
    for(const s of q.steps){const p=s.at??s.options?.[0]?.at;if(!p)continue;const now=inside(p[0],p[1]);if(was&&!now&&!s.jump)list.push([q.id+'/'+s.id,s]);was=now}}
  assert.deepEqual(list.map(l=>l[0]),['hinge/kiln','cloaks/two','sherds/draw','b2-fire/walkS','b3-boy/mother']);
  for(const [id,s] of list){assert.ok(s.night?.length<330,id);if(s.hour)for(let m=0;m<12;m++)assert.ok(!shut(s.hour,m*6),id)}
});

test('the fire goes through the city in his hands: about two minutes, lost only by whoever does nothing, and never the errand',async t=>{
  const {Coals,PACE,BACKED}=await import('../src/game/story-ember.js'),steps=P=>P.quests.find(q=>q.id==='b2-fire').steps,walk=steps(two).find(s=>s.id==='walk'),short=steps(two).find(s=>s.id==='walkS');
  assert.ok(works.Ember===undefined);for(const s of [walk,short])assert.ok(s.do==='go'&&s.again&&s.hearth?.length===4&&s.leap.hour===18.4);
  // A street with a lane every twenty metres on one side or the other. skill: how often he turns the right way.
  const go=(length,skill,calm,seed)=>{const c=new Coals({calm,seed}),rnd=live(seed+3);let x=0,s=0,low=1,winds=0,pick=0,look=0,gone=0;while(x<length&&s<900){const dt=1/30,g=c.gust,stop=skill>0&&!g&&c.heat<.45||skill>0&&!g&&s-look<0;const v=stop?0:g&&pick?BACKED:PACE;x+=v*dt;gone+=v*dt;s+=dt;
      if(Math.floor(s*4)!==Math.floor((s-dt)*4)){const lane=(Math.floor(x/20)*7)%3,at=x%20<4;if(c.corner(gone,[at&&lane!==1?9:2,at&&lane===1?9:2])){winds++;pick=rnd()<skill?c.gust.from:rnd()<.5?-c.gust.from:0}gone=0}
      if(!c.gust)pick=0;if(!c.step(dt,{back:pick,still:v===0}))return {out:x,s,winds};low=Math.min(low,c.heat)}return {s,low,winds,heat:c.heat}};
  const long=245,said=[];
  for(const calm of [false,true])for(let i=1;i<9;i++){const g=go(long,1,calm,i);assert.ok(!g.out&&g.s>98&&g.s<135&&g.low>.4&&g.winds>=6,JSON.stringify(g));if(i<3)said.push(JSON.stringify(g))}
  let lost=0;for(let i=1;i<21;i++){if(go(long,0,false,i).out)lost++;assert.ok(!go(long,.7,true,i).out,'a gentle wind forgives')}assert.ok(lost>=16,'doing nothing keeps it alight '+lost);
  t.diagnostic(said.join(' ')+' lost by doing nothing '+lost+' of 20');
  const c=new Coals({});c.gust={from:1,t:1.5,long:3};const a=c.heat;c.step(.1,{back:1});const kept=a-c.heat;c.heat=a;c.step(.1,{back:-1});assert.ok(a-c.heat>kept*5);
});
test('with a pot in both hands he cannot run, and left and right turn his back, not his feet',async()=>{
  const {Ember,PACE,BACKED}=await import('../src/game/story-ember.js'),walker={yaw:0,worldPos:{x:0,y:1.6,z:0},_feetY:0,_isGrounded:true},cards=[],lamps=new Map(),said=[],story={state:{flags:{}},holds:new Set(),lamps,lampAt:(k,v)=>lamps.set(k,v),aside:x=>said.push(x),hero:{held:null},_leap:j=>cards.push(j),xp:{settings:{motion:'off'},walker,getHour:()=>17.5,collision:{raycastCameraArm:()=>1},engine:{addWorld(){}}}};
  const e=new Ember(story,{again:'Again.',hearth:[1,2,0,0]}),want={x:0,z:-1,amount:1,run:true,sprint:true,slow:0};walker.laden(want,0);assert.deepEqual([want.run,want.sprint,want.slow,want.z],[false,false,PACE,-1]);
  e.coals.gust={from:-1,t:1.6,long:2.5};const w=Math.SQRT1_2,aside={x:-w,z:-w,amount:1,run:false,slow:0};walker.laden(aside,-w);assert.ok(aside.x===0&&Math.abs(aside.z+1)<1e-9&&aside.slow===BACKED);e.update(.05);assert.ok(e.coals.safe&&e.carry.turn>0,'his back is to the left');assert.ok(lamps.get('ember')[3]>.2);
  for(let i=0;i<200&&!cards.length;i++){e.side=1;e.coals.gust??={from:-1,t:1,long:3};e.update(.1)}
  assert.deepEqual(cards.map(c=>[c.card,c.to[0]]),[['Again.',1]]);assert.equal(story.state.flags['b2:out'],1);assert.ok(e.coals.heat>.7&&e.coals.calm);e.end();assert.ok(walker.laden===null&&!lamps.size);
});
test('a conversation needs a free way, a counter does not stop it, a wall does',async()=>{
  const {free}=await import('../src/game/talk-free.js'),wall=h=>({raycastCameraArm:(x,y,z,a,b,c)=>y<h&&Math.abs(z-c)>.1&&Math.sign(z-1)!==Math.sign(c-1)?.4:1}),at=(h,way=true)=>free({collision:wall(h),ground:()=>0,clear:()=>way},[0,0,0],[0,3]);
  assert.equal(at(.9),true);assert.equal(at(1.25),false);assert.equal(at(.4,false),false);assert.equal(at(3),false);
});
test('whoever has something to say can be reached: every talk of every book, in the real city',async t=>{
  const {free}=await import('../src/game/talk-free.js'),{prepareWorld}=await import('../tools/city-geometry.mjs'),{heightAt}=await import('../src/world/athens_heightfield.js'),{Wayfinder}=await import('../src/ui/wayfinder.js'),{cast:main}=await import('../src/game/story-acts.js'),{hillScenes}=await import('../src/game/story-speech.js'),{world}=await prepareWorld();
  const scenesAll={...hillScenes,...all.scenes},wf=Object.create(Wayfinder.prototype);Object.assign(wf,{ground:heightAt,world,collision:world,blocked:(x,z,g)=>!!world.resolveCapsule(x,z,g,.34,1.75,null).hitCount});
  const reach=({collision:world,ground:heightAt,clear:(a,b)=>wf.clear(a,b)}),bad=[];let n=0;
  for(const q of [...story,...all.quests])for(const s of q.steps){if(s.do!=='talk'||!s.at||!scenesAll[s.scene]||scenesAll[s.scene].place)continue;const who=scenesAll[s.scene].who[0],c=[...main,...all.cast].filter(c=>c.id===who&&c.at&&Math.hypot(c.at[0]-s.at[0],c.at[1]-s.at[1])<8);
    for(const p of c){n++;let ok=0;for(const r of [1.3,1.9,2.6,3.4,4.4])for(let i=0;i<16;i++){const x=p.at[0]+Math.cos(i*.3927)*r,z=p.at[1]+Math.sin(i*.3927)*r,y=heightAt(x,z);if(!world.resolveCapsule(x,z,y,.34,1.75,null).hitCount&&free(reach,[x,y,z],p.at))ok++}if(ok<4)bad.push(q.id+'/'+s.id+' '+who+' '+p.at+' '+ok)}}
  t.diagnostic(n+' places');assert.deepEqual(bad,[]);
  // Myrto's yard: from the meadow outside the wall he is called, not talked to.
  const m=main.find(c=>c.id==='cloak-1').at;let over=0;for(let i=0;i<40;i++){const a=i*.157,x=m[0]+Math.sin(a)*4.5,z=m[1]+Math.cos(a)*4.5;if(!free(reach,[x,heightAt(x,z),z],m))over++}assert.ok(over>3);
});
test('who comes after something is not here before it',async()=>{
  const src=(await import('node:fs')).readFileSync(new URL('../src/game/story-mode.js',import.meta.url),'utf8');assert.match(src,/if\(!q\)return !c\.after/);
});
test('her kiln goes out in the wet month and burns again once the coals are in it',async()=>{
  const K=await import('../src/game/story-kiln.js'),q=id=>({done:x=>x==='hinge',step:x=>x==='b2-fire'&&id?{id}:null});
  assert.deepEqual([null,'cold','light','scrawl'].map(id=>K.fired(q(id))),[true,false,false,true]);assert.ok(K.fired(q('light'),2)&&!K.fired(q('light'),1));
  const {make,places,words}=await import('../src/life/sets/things.js'),g=make.scrawl();for(const n of ['plaster','letters','smear'])assert.ok(g.getObjectByName(n));assert.ok(words.y>1.2&&places.some(p=>p[0]==='scrawl'));
});
test('what the pot asks of him takes no name that he already has',async()=>{
  const {Hero}=await import('../src/game/hero.js'),{WalkerController}=await import('../src/core/walker_controller.js');
  for(const n of ['bending'])assert.ok(!(n in (Hero?.prototype??{})),n);assert.ok(!('laden' in (WalkerController?.prototype??{})));assert.ok(Hero?.prototype,'the hero is a class');
});
test('every lens of the trial sees whoever speaks, past the awning and its poles',async()=>{
  const X=await import('../src/life/court/lenses.js'),{lostSites}=await import('../src/city/lost-sites.js').then(async m=>({lostSites:(await import('../src/city/city-plan.js')).cityPlan().sites})),site=lostSites.find(s=>s.id==='lost-lawcourt'),aw=site.things.find(t=>t[0]==='awning'),j=site.things.find(t=>t[0]==='jury');
  assert.deepEqual([aw[1],aw[2]],X.awning);
  const kit=(await import('node:fs')).readFileSync(new URL('../src/world/sanctuary-kit.js',import.meta.url),'utf8');assert.match(kit,/k\.box\(1\.5,\.36,1\.2,lime,\[s\*1\.9,\.12,1\.6\]\)/);assert.match(kit,/k\.box\(1\.1,\.1,\.4,lime,\[s\*1\.9,\.02,2\.4\]\)/);
  assert.ok(X.treads.every(t=>Math.abs(Math.abs(t.at[0]-j[1])-1.9)<.01)&&Math.abs(X.treads[0].at[1]-j[2]-1.6)<.01);
  // The old lens stood above the cloth.
  assert.ok(!X.free([8.7,2.45,13.0],[9.1,.85,4.2]));assert.ok(!X.free([8.7,2.25,13.4],[9.1,.85,4.2]));
  const bad=[];for(const [k,all] of Object.entries(X.lenses))all.forEach((l,i)=>{if(!(k==='witness'||i===0?X.shows(l,16/9):X.free(l.eye,l.aim)))bad.push(k+i+' '+JSON.stringify(l.heads.map(p=>X.seen(l,p))))});assert.deepEqual(bad,[]);
  for(const a of [16/9,4/3,.75,390/844])for(const k of Object.keys(X.lenses))for(const n of [0,1,2]){const l=X.lens(k,a,n);assert.ok(X.shows(l,a),k+' at '+a.toFixed(2)+' '+JSON.stringify(l))}
  // In the front pictures no pole stands beside his head.
  for(const k of ['foe','speak','jury']){const l=X.lenses[k][0],h=X.seen(l,l.heads[0])[0];for(const [x,z] of (await import('../src/world/awning-shape.js')).poles){const s=X.seen(l,[9+x,1.9,11.9+z]);if(s)assert.ok(Math.abs(s[0]-h)>.13,k+' '+s[0]+' '+h)}}
});
test('he steps up on the stone and stands on it, and comes down again',async()=>{
  const {Steps,blocks}=await import('../src/life/court/stone.js'),{stand,foot}=await import('../src/life/court/lenses.js'),V=(await import('three')).Vector3,B=blocks(61.1),[x,z]=court(8,13);
  const w={worldPos:new V(x,62.7,z),velocity:new V(),eyeHeight:1.62,_feetY:61.1,_groundYAt(x,z){let y=61.1;for(const t of B){const a=x-t.cx,b=z-t.cz;if(Math.abs(a*t.cosR-b*t.sinR)<=t.halfW+.06&&Math.abs(a*t.sinR+b*t.cosR)<=t.halfD+.06)y=Math.max(y,t.maxY)}return y}},hero={face:null};
  const s=new Steps({world:{},xp:{walker:w},hero}),run=()=>{let n=0,top=0,y=w._feetY,rises=0;while(s.busy&&n<900){s.update(1/60);n++;top=Math.max(top,Math.hypot(w.velocity.x,w.velocity.z)*(1-14/60));if(w._feetY!==y){rises++;y=w._feetY}}return [n/60,top,rises]};
  s.up();const up=run();assert.ok(up[0]<3.2&&up[1]<1.2&&up[2]===2,up.join());assert.ok(Math.abs(w._feetY-61.4)<1e-6);{const [a,b]=court(...stand);assert.ok(Math.hypot(a-w.worldPos.x,b-w.worldPos.z)<.03)}
  s.down();const down=run();assert.ok(down[0]<3.2&&Math.abs(w._feetY-61.1)<1e-6);{const [a,b]=court(...foot);assert.ok(Math.hypot(a-w.worldPos.x,b-w.worldPos.z)<.03)}s.free();assert.equal(hero.face,null);
});
