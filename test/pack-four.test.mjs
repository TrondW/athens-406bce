// Book Four: the missions hang together, are played through in every branch by
// a life that has to earn its money, remember what was chosen, and stand on
// ground that can be walked. The works can be won, lost and left.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as four from '../src/game/pack-four.js';
import {faults,Quests} from '../src/game/quests.js';
import {all,clashes} from '../src/game/packs.js';
import {quests as main,cast as mainCast} from '../src/game/story-acts.js';
import {people as mainPeople,scenes as mainScenes} from '../src/game/story-text.js';
import {hillScenes} from '../src/game/story-speech.js';
import {walks} from '../src/game/talk-script.js';
import {plugins,works} from '../src/life/plugins.js';
import {goods} from '../src/life/goods.js';
import {slot} from '../src/life/calendar.js';
import {corridors} from '../src/geo/port-roads.js';
import {Front,Turn,line,at} from '../src/life/grain/front.js';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {heightAt} from '../src/world/athens_heightfield.js';
import {lifeHost} from './support/life-host.mjs';
globalThis.document??={activeElement:null};
const people={...mainPeople,...all.people},{quests,scenes,cast}=four;
const words=o=>typeof o==='string'?[o]:o&&typeof o==='object'?Object.values(o).flatMap(words):[];

test('the missions hang together and clash with nobody',()=>{
  assert.deepEqual(faults([...main,...quests],{...hillScenes,...mainScenes,...scenes}),[]);assert.deepEqual(clashes(),[]);
  assert.ok(quests.length>=6&&quests.length<=8);
  for(const [id,s] of Object.entries(scenes)){for(const w of s.who)assert.ok(people[w],id+' '+w);for(const w of walks(s))for(const b of w.said)if(b.who)assert.ok(s.who.includes(b.who),id+': '+b.who)}
  for(const c of cast)assert.ok(people[c.id]&&c.at.every(Number.isFinite)&&Number.isFinite(c.yaw),c.id);
  for(const l of four.later)assert.ok(scenes[l.scene]&&people[l.who]&&quests.some(q=>q.id===l.after));
  for(const q of quests){assert.ok(four.evidence[q.id]?.known.length&&four.evidence[q.id].ours,q.id);
    for(const s of q.steps){for(const i of [s.gives??[],s.takes??[],s.item??[]].flat())assert.ok(four.things[i]&&four.drawings[i],i);if(s.lesson)assert.ok(four.lessons[s.lesson],s.lesson);for(const r of [s.reward,q.reward])for(const g of Object.keys({...r?.goods,...r?.stash}))assert.ok(goods[g],g);if(s.do==='work')assert.ok(works[s.work],s.work)}
    if(q.lesson)assert.ok(four.lessons[q.lesson])}
  for(const [id,l] of Object.entries(four.lessons))assert.ok(l.text.split(' ').length<=70&&l.source&&['attested','inferred','disputed'].includes(l.sure),id);
});
test('the words keep to the house style',()=>{
  const said=[...words(quests.map(q=>({...q,steps:q.steps.map(s=>[s.task,s.where,s.note,s.prompt,s.again,s.meanwhile,s.jump?.card,s.leap?.card])}))),...words(scenes),...words(four.lessons).filter(t=>!/\d–\d/.test(t)),...words(four.things),...Object.values(four.evidence).flatMap(e=>[e.ours,...e.known.map(k=>k[1])])];
  for(const t of said){assert.doesNotMatch(t,/[—–]|'|undefined/,t);assert.ok(t.length<=430,t)}
  const tell=[];for(const s of Object.values(scenes))for(const w of walks(s))for(const b of w.said){if(b.who==='lykos'&&b.text.split(' ').length>32)tell.push(b.text);if(b.say)assert.doesNotMatch(b.say,/!/)}
  // Only in the night at the gate does he say more than he has to.
  assert.deepEqual([...new Set(tell)].filter(t=>!t.startsWith('A man off the Paralos')),['Your man there has been shaved three times. Forty ships, he says. I asked him who told him. He looked at the ceiling. There isn’t a ceiling here, so now he’s looking at you.']);
});
test('every choice comes back at least three times in other mouths',t=>{
  const count={};const seen=(o,id)=>{if(Array.isArray(o))return o.forEach(x=>seen(x,id));if(!o||typeof o!=='object')return;if(o.if)for(const k of Object.keys(o.if))(count[k]??=new Set()).add(id);Object.values(o).forEach(v=>seen(v,id))};
  for(const [id,s] of Object.entries(scenes))seen(s.beats,id);
  const table=Object.fromEntries(Object.entries(count).map(([k,v])=>[k,v.size]));t.diagnostic(JSON.stringify(table));
  for(const k of ['g:name','g:measure','g:oar','g:rumour','g:payout','g:night'])assert.ok(count[k]?.size>=3,k+' '+count[k]?.size);
});

// ---- played through ----
function play(pick,{obols=60}={}){
  const g=lifeHost({plugins:[...plugins],works,quests:[...quests.map(q=>({...q,needs:(q.needs??[]).filter(n=>n!=='bier')}))],lessons:all.lessons,scenes:all.scenes}),{life,state}=g,Q=g.quests;life.begin();life.give({obols});const log=[];
  life.s.slot=slot('Elaphebolion',30);
  for(let n=0;state.done.length<quests.length;n++){
    assert.ok(n<400,'stuck at '+JSON.stringify(state.step)+' '+life.s.slot);Q.begin();const q=Q.active()[0];
    if(!q){life.dawn({quiet:true});life.give({obols:12});continue}
    const s=Q.step(q);log.push(q.id+'/'+s.id);
    if(s.do==='talk'){const w=[...walks(scenes[s.scene],state.flags)],i=pick(s.scene,w.length);Object.assign(state.flags,w[i%w.length].flags);assert.ok(Q.did('talk',s.scene))}
    else if(s.do==='choose')assert.ok(Q.did('choose',s.key,s.options[pick(s.key,s.options.length)%s.options.length].value));
    else if(s.do==='work')assert.ok(Q.did('work',s.work,1));
    else if(s.do==='life'){assert.ok(life.meets(s.want),q.id+'/'+s.id+' cannot be paid from '+life.purse.obols);assert.ok(Q.tick({x:s.at?.[0]??0,z:s.at?.[1]??0,hour:12}))}
    else if(['go','wait','stay'].includes(s.do))assert.ok(Q.tick({x:s.at[0],z:s.at[1],hour:s.hour??12,dt:s.seconds??0}));
    else assert.ok(Q.did(s.do,s.who??s.thing));
  }
  return {g,log,flags:state.flags};
}
test('played through in every branch, on the days it belongs to',t=>{
  const ways=new Set(),seen={};
  for(let k=0;k<60;k++){const r=play((id,n)=>Math.floor(k/[1,3,2,5,7,4,6,9][id.length%8])%n);ways.add(['g:share','g:oar','g:measure','g:rumour','g:payout','g:night','g:door'].map(f=>r.flags[f]).join(' '));
    for(const f of Object.keys(r.flags).filter(f=>f.startsWith('g:')))(seen[f]??=new Set()).add(r.flags[f]);assert.ok(r.g.life.s.slot>=slot('Boedromion',24,1));assert.deepEqual(r.g.state.items,[ 'g-onion' ])}
  t.diagnostic(ways.size+' different lives');t.diagnostic(JSON.stringify(Object.fromEntries(Object.entries(seen).map(([k,v])=>[k,[...v]]))));
  for(const [f,n] of [['g:share',2],['g:name',2],['g:clause',2],['g:measure',3],['g:oar',2],['g:rumour',3],['g:payout',3],['g:night',3],['g:door',3]])assert.equal(seen[f].size,n,f);
});
test('what it costs and what it gives is an ordinary week, not a fortune',t=>{
  const sum=share=>['silver','grain','again'].map(pay=>{let o=0;for(const q of quests)for(const s of q.steps){const f={'g:share':share,'g:payout':pay,'g:oar':'sworn','g:night':'up'};if(s.only&&!Object.entries(s.only).every(([k,v])=>f[k]===v))continue;o+=s.reward?.obols??0;for(const [g,n] of Object.entries(s.reward?.stash??{}))o+=goods[g].price*n}return pay+' '+o});
  t.diagnostic('silver share: '+sum('silver')+'; hands: '+sum('hands'));for(const s of [...sum('silver'),...sum('hands')])assert.ok(Math.abs(+s.split(' ')[1])<=45,s);
});

test('everybody stands on open ground, can be reached, and the followed man has a road',async()=>{
  const {world}=await prepareWorld(),free=(x,z,r)=>{const y=heightAt(x,z);return y>.12&&!world.resolveCapsule(x,z,y,r,1.75,null).hitCount},wrong=[];
  for(const c of cast)if(!free(...c.at,.2))wrong.push(c.id+' '+c.at);
  const near=([x,z],name)=>{for(let i=0;i<24;i++){const a=i*2.39996,r=.4+1.8*(i/24);if(free(x+Math.cos(a)*r,z+Math.sin(a)*r,.35))return}wrong.push(name+' cannot be reached')};
  for(const q of quests)for(const s of q.steps){if(s.at)near(s.at,q.id+'/'+s.id);for(const o of s.options??[])near(o.at,s.key+' '+o.value);for(const j of [s.jump,s.leap])if(j&&!free(j.to[0],j.to[1],.4))wrong.push(q.id+'/'+s.id+' sets him down in something')}
  const {Wayfinder}=await import('../src/ui/wayfinder.js'),way=new Wayfinder({ground:heightAt,blocked:(x,z,y)=>y<.12||world.resolveCapsule(x,z,y,.5,1.75,null).hitCount>0}),run=(a,b)=>{way.cell=2;const g=way.search(a,b);let r;do r=g.next();while(!r.done);return r.value?.reached};
  for(const q of quests)for(const s of q.steps)if(s.jump&&!run(s.jump.to,s.at))wrong.push(q.id+'/'+s.id+' leads nowhere');
  const S=four.spots;for(const [a,b] of [[S.road,S.bend],[S.bend,S.hut],[S.hut,S.runner],[S.runner,S.old],[S.old,S.well],[S.well,S.last],[S.last,S.gate],[S.crying,S.helm],[S.quay,S.nauson],[S.quay,S.chrysis],[S.quay,S.mole],[S.slip,S.shed],[S.slip,S.lists]])if(!run(a,b))wrong.push('no way from '+a+' to '+b);
  const tr=quests.find(q=>q.id==='g-rumour').steps.find(s=>s.do==='trail');let from=tr.at;for(const p of tr.path){const n=Math.ceil(Math.hypot(p[0]-from[0],p[1]-from[1]));for(let i=0;i<=n;i++){const x=from[0]+(p[0]-from[0])*i/n,z=from[1]+(p[1]-from[1])*i/n;if(!free(x,z,.25)){wrong.push('the followed man walks through something at '+x.toFixed(1)+','+z.toFixed(1));break}}from=p}
  assert.deepEqual(wrong,[]);
});

test('the news comes up the road: it reaches him, passes him, and never waits for ever',()=>{
  const road=line(corridors.protected.slice().reverse());assert.ok(road.total>5000);const p=at(road,road.total/2);assert.ok(p.every(Number.isFinite)&&Math.abs(Math.hypot(p[2],p[3])-1)<1e-6);
  for(const speed of [0,1.6,4.2,7]){const f=new Front(road.total);let me=4300;f.phase('road',me);for(let t=0;t<20;t+=.1)f.update(.1,me);assert.ok(f.level()<.01,'nothing is heard yet');
    f.phase('still',me);for(let t=0;t<16;t+=.1)f.update(.1,me);assert.ok(f.gap(me)>600&&f.level()>.1,'far off, and heard '+f.level());
    f.phase('what',me);for(let t=0;t<40;t+=.1)f.update(.1,me);assert.ok(f.gap(me)>100);f.phase('ran',me);for(let t=0;t<60;t+=.1)f.update(.1,me);assert.ok(f.gap(me)>60&&f.gap(me)<330&&f.level()>.4,'close '+f.gap(me));
    f.phase('old',me);let last=f.at;for(let t=0;t<600&&me<road.total;t+=.1){me=Math.min(road.total,me+speed*.1);f.update(.1,me);assert.ok(f.at>=last&&f.at-last<1.2);last=f.at}
    if(speed<2)assert.ok(f.gap(me)<0,'it went over him');assert.ok(f.gap(me)<900,'he is not alone with the silence: '+f.gap(me))}
  const g=new Front(road.total);for(let i=0;i<9;i++)g.update(.1,0);g.phase('old',4500);assert.ok(g.gap(4500)<300,'the frames before he is found do not send it back to the harbour');
  const f=new Front(road.total);f.phase('old',4500);assert.ok(f.gap(4500)>0&&f.gap(4500)<300,'taken up again');
  // It comes from the harbour: with the harbour on his right hand it is on the right.
  const s=new Front(road.total);s.at=3000;at(road,3300,p);const yaw=Math.atan2(-p[3],p[2]);const r=[Math.cos(yaw),-Math.sin(yaw)];const want=-(p[2]*r[0]+p[3]*r[1]);assert.ok(Math.sign(s.side(3300,yaw,road))===Math.sign(want));
});

// ---- the works ----
const run=async(name,opts,hand,max=9000)=>{const g=lifeHost({plugins:[],works});let score;const C=await works[name](),w=new C(g.life,opts,s=>{score=s});w.begin();let n=0;for(;score===undefined&&n<max;n++){hand(w,n/60);w.update(1/60)}w.gone();assert.equal(w.down.size,0,'no key is left down');return {score,sec:n/60}};
const hold=(w,n,on)=>on?w.hit(n):w.let(n);
test('each work rewards care, survives clumsiness, and can be left',async t=>{
  const care={
    'g-caulk':[{},(w)=>{const i=w.fill.findIndex(f=>f<.7);if(w.heat<.3&&!(w.dip>0)){hold(w,'act',false);w.hit('up');w.let('up');return}const x=(i+.5)/w.fill.length,d=x-w.x;hold(w,'right',i>=0&&d>.012);hold(w,'left',i>=0&&d<-.012);hold(w,'act',!(w.dip>0)&&Math.abs(d)<.03)}],
    'g-measure':[{rounds:6},w=>{const want=w.level<1.07;hold(w,'act',want&&!w.striking);if(!want&&w.flow<.05&&!w.striking){w.hit('right');w.let('right')}}],
    'g-haul':[{},w=>hold(w,'act',w.piping&&w.phase>.12)],
    'g-lamp':[{},w=>{const goal=Math.max(-1,Math.min(1,-w.x*2-w.wind()*.75)),d=goal-w.lamp;hold(w,'right',d>.03);hold(w,'left',d<-.03)}],
  };
  for(const [k,[opts,hand]] of Object.entries(care)){const a=await run(k,opts,hand);t.diagnostic(k+' careful '+a.score?.toFixed(2)+' in '+a.sec.toFixed(0)+' s');assert.ok(a.score>=.7,k+' '+a.score);assert.ok(a.sec<110,k+' takes '+a.sec)}
  const cmp=await run('g-measure',{compare:true},(w,s)=>{const n=Math.floor(s/2);if(n===w.last)return;w.last=n;const k=['act','right','act','up','right','act','left','up'][n];if(k){w.hit(k);w.let(k)}});assert.equal(cmp.score,1);
  // Somebody who only hammers on one key gets to an end as well, and it is a poorer one.
  const h=await run('g-haul',{},(w,s)=>hold(w,'act',Math.floor(s*4)%2===0));t.diagnostic('g-haul hammered '+h.score.toFixed(2));assert.ok(h.score<.8);
  const l=await run('g-lamp',{},()=>{});t.diagnostic('g-lamp left standing '+l.score.toFixed(2)+' in '+l.sec.toFixed(0)+' s');assert.ok(l.score>=.25,'he is never stuck');
  for(const k of Object.keys(care)){const C=await works[k](),g=lifeHost({plugins:[],works});let s='none';const w=new C(g.life,{},v=>s=v);w.begin();w.hit('act');w.key({code:'Escape',preventDefault(){}});assert.equal(s,null);assert.equal(w.down.size,0)}
});
test('the lens goes back to the lamps slowly, comes round again, and is the player’s the moment he touches it',()=>{
  for(const dt of [1/120,1/60,1/24]){
    let yaw=6.1,most=0,far=0,last=yaw;const t=new Turn(yaw,yaw+2.9);let n=0;while(!t.over&&n++<4000){yaw=t.step(dt,yaw);most=Math.max(most,Math.abs(yaw-last)/dt);far=Math.max(far,Math.abs(yaw-6.1));last=yaw}
    assert.ok(Math.abs(yaw-6.1)<1e-6&&Math.abs(far-2.9)<1e-3&&most<1.3,yaw+' '+far+' '+most);
  }
  const t=new Turn(0,3);let yaw=0;for(let i=0;i<100;i++)yaw=t.step(1/60,yaw);yaw+=.05;assert.equal(t.step(1/60,yaw),yaw);assert.ok(t.over);
});
