// What is due, the larder of the hungry winter, and the next date that matters.
import test from 'node:test';
import assert from 'node:assert/strict';
import {plugins} from '../src/life/plugins.js';
import {dues,ways,owed,sum,stoa,nextDate} from '../src/life/dues/index.js';
import {threads,byId,pawn} from '../src/life/dues/threads.js';
import {expected} from '../src/life/dues/dates.js';
import * as winter from '../src/life/dues/winter.js';
import {supply,siege} from '../src/life/market/prices.js';
import {stock,sellers} from '../src/life/market/sellers.js';
import {places} from '../src/life/trades/places.js';
import {trades,isOpen} from '../src/life/trades/index.js';
import {ahead,dayPage} from '../src/life/home/night.js';
import {now as pageNow} from '../src/life/hud/pages.js';
import {slot,date} from '../src/life/calendar.js';
import {all} from '../src/game/packs.js';
import {lifeHost} from './support/life-host.mjs';
globalThis.document??={activeElement:null,querySelector:()=>({})};
const start=(o={})=>{const x=lifeHost({plugins,...o});x.life.begin();x.life.give({obols:o.obols??42});x.life.s.slot=o.slot??9;x.host.settings={pressure:o.pressure??'full'};x.host.setHour(10);return x};
const host_=x=>x.host.h('div',null,...pageNow(x.life).filter(Boolean)).text;
const M=x=>x.life.mine('dues'),P=new Map(places.map(p=>[p.id,p]));
const piece=(x,id,score)=>{const {life}=x,p=P.get(id),t=life.mine('trades');if(!isOpen(p,life))return;if(t.day.slot!==life.s.slot)t.day={slot:life.s.slot,paid:[],own:[],tried:0};trades.ended(life,p,p.pieces[0],{paid:true,own:false,l:life.skill.level(p.skill)},score,{});if(life.screen)life.close()};

test('a careful man is short of money about one day in five of the first twenty, and never hungry twice running',()=>{
  for(const score of [.6,.7,.85]){
    const x=start(),{life}=x;let short=0,row=0,worst=0;const told=[];
    for(let d=0;d<20;d++){
      x.host.setHour(10);const n=M(x).now;if(n&&!told.some(([s])=>s===n.said))told.push([n.said,n.id]);
      if(n&&byId.get(n.id).silver&&!life.purse.can(n.n)||life.purse.obols<5)short++;
      piece(x,'wheel',score);piece(x,'paint',score);
      if(n&&byId.get(n.id).food&&!ways.can(life)&&life.purse.pay(6,'barley'))life.stash.add('barley',2,{force:true});
      if(ways.can(life))ways.pay(life);else if(n&&n.due<=life.s.slot&&!ways.delay(life)){ways.pawn(life);if(ways.can(life))ways.pay(life)}
      if(M(x).pawn&&life.purse.can(ways.price(life)+20))ways.redeem(life);
      life.dawn();row=life.s.fed<1?row+1:0;worst=Math.max(worst,row);
    }
    assert.ok(short>=3&&short<=6,score+': '+short+' days');assert.ok(worst<2);
    assert.equal(told[0][0],10,'from the second day on');for(let i=1;i<told.length;i++)assert.ok(told[i][0]-told[i-1][0]>=3&&told[i][0]-told[i-1][0]<=7,JSON.stringify(told));
  }
});
test('told two days ahead by a person he can find, and there are always two ways, one of which costs no silver',()=>{
  for(const t of threads){
    const x=start(),{life}=x;if(t.want)life.meets=()=>true;M(x).was=Object.fromEntries(threads.filter(o=>o!==t).map(o=>[o.id,9]));const report=life.dawn();
    const n=M(x).now;assert.equal(n.id,t.id);assert.equal(n.due-life.s.slot,2);const line=report.find(r=>r.kind==='due');assert.ok(line.text.includes(t.name)&&!/[{}]/.test(line.text),line.text);assert.match(line.text,/the \d+(st|nd|rd|th)/);
    const at=dues.place(t,10);assert.ok(at.at,t.id+' is there in the morning');life.meets=()=>true;x.go(...(t.at?at.thing:at.at));assert.ok(x.offers().some(o=>o.id==='dues:'+t.id),t.id);
    assert.ok(ways.canDelay(life));if(t.silver)assert.ok(ways.canWork(life));
    x.offers().find(o=>o.id==='dues:'+t.id).act();assert.ok(life.screen.el.text.includes(t.title));life.close();
    assert.ok(owed(life).task.includes(t.name));assert.ok(host_(x).includes(t.name+' is waiting for'));assert.equal(nextDate(life).kind,'due');
  }
});
test('paid, it comes back; put off, once; worked off, it costs no silver; not done, there is a way back',()=>{
  const fresh=(o={})=>{const x=start(o);x.life.dawn();return x};
  let x=fresh(),{life}=x;assert.equal(M(x).now.id,'wood');life.purse.earn(300,'');const had=life.purse.obols,n=M(x).now.n;assert.equal(ways.pay(life),byId.get('wood').pay);assert.equal(life.purse.obols,had-n);assert.equal(M(x).now,null);assert.equal(M(x).back.length,1);
  assert.ok(life.dawn().some(r=>r.text===byId.get('wood').paid));let back=0;for(let i=0;i<6;i++)for(const r of life.dawn())if(/sold the jars/.test(r.text))back=r.obols;assert.ok(back>=n);
  x=fresh();({life}=x);const due=M(x).now.due;assert.ok(ways.delay(life));assert.equal(M(x).now.due,due+2);assert.equal(ways.delay(life),null,'once');
  x=fresh();({life}=x);const purse=life.purse.obols;for(let i=0;i<3;i++){x.host.setHour(9);assert.ok(ways.work(life));assert.equal(ways.work(life),null,'once a day');if(i<2){M(x).now.due+=9;life.s.slot++}}assert.equal(M(x).now,null);assert.equal(M(x).done.end,'paid');assert.equal(life.purse.obols,purse);assert.equal(M(x).back.length,0);
  x=fresh();({life}=x);life.dawn();life.dawn();const r=life.dawn();assert.ok(r.some(r=>r.text===byId.get('wood').missed));assert.ok(M(x).now.missed);life.purse.earn(300,'');assert.equal(ways.pay(life),byId.get('wood').later);
  x=fresh();({life}=x);for(let i=0;i<9;i++)life.dawn();assert.equal(M(x).now,null);assert.equal(M(x).done.end,'missed');
});
test('the cloak can be pledged, and comes back',()=>{
  const x=start(),{life}=x;life.dawn();life.s.obols=10;assert.ok(ways.pawn(life));assert.equal(ways.pawn(life),null);const n=M(x).pawn.n;assert.equal(life.purse.obols,10+n);life.purse.earn(20,'');assert.ok(ways.price(life)>n);assert.equal(ways.redeem(life),pawn.back);assert.equal(M(x).pawn,null);
});
test('a jug from his own hands, or a bought one',()=>{
  const x=start(),{life}=x;M(x).was=Object.fromEntries(threads.filter(t=>t.id!=='pot').map(t=>[t.id,9]));life.dawn();assert.equal(M(x).now.id,'pot');assert.ok(!ways.can(life));
  piece(x,'wheel',.2);assert.ok(!ways.can(life),'it did not stand');piece(x,'wheel',.7);assert.ok(ways.can(life));assert.equal(ways.pay(life),byId.get('pot').pay);
  const y=start();M(y).was={...M(x).was};delete M(y).was.pot;y.life.dawn();y.life.give({goods:{jug:1}});assert.equal(ways.pay(y.life),byId.get('pot').bought);
});
test('the settings slow it down or switch it off, and the siege is thread enough',()=>{
  const g=start({pressure:'gentle'});g.life.dawn();assert.equal(M(g).now.due-g.life.s.slot,4);const f=start();f.life.dawn();assert.ok(M(g).now.n<M(f).now.n);
  const o=start({pressure:'off'});for(let i=0;i<20;i++)o.life.dawn();assert.equal(M(o).now,null);
  const s=start({slot:slot('Maimakterion',1,1)});for(let i=0;i<20;i++)s.life.dawn();assert.equal(M(s).now,null);
});
test('a spoilt save becomes a whole one, and a good one stays',()=>{
  const x=start();x.life.dawn();x.life.s.obols=5;ways.pawn(x.life);const raw=JSON.parse(JSON.stringify(M(x)));assert.deepEqual(dues.clean(raw),raw);assert.deepEqual(dues.clean({now:{id:'gold',due:'x'},back:[1],pawn:7,was:{x:2}}),dues.fresh());
});
test('the evening, the morning and the page Now name the next date, whatever day it is',()=>{
  const story=all.quests.filter(q=>q.when?.day&&!q.side);for(const q of story)assert.ok(expected[q.id],q.id+' is not announced');
  const x=start({quests:story});x.host.xp=null;const {life,host}=x,done=x.state.done;done.push('bier');
  for(let s=slot('Pyanopsion',30);s<slot('Mounichion',30,1);s++){
    life.s.slot=s;for(const q of story)if(slot(...q.when.day)<=s&&!done.includes(q.id))done.push(q.id);
    const n=nextDate(life);assert.ok(n.slot>s&&n.text.length>20&&!/[{}]/.test(n.text),n.text);assert.ok(ahead(life).includes(n.text)||n.kind==='feast'||n.kind==='debt',ahead(life));
    assert.ok(host.h('div',null,...dayPage(life,date(s),[])).text.includes(n.text));assert.ok(host.h('div',null,...pageNow(life).filter(Boolean)).text.includes(n.text));
  }
  life.s.slot=slot('Maimakterion',12,1);x.state.done.splice(0,99,...story.filter(q=>slot(...q.when.day)<=life.s.slot).map(q=>q.id),'bier');assert.equal(nextDate(life).text,'It’s his street’s turn on the wall on the 24th.');
});
test('the divided jar is the larder for forty days; then silver buys less, on some days nothing, and nobody is hungry twice running',()=>{
  const from=slot('Maimakterion',6,1),peace=slot('Mounichion',18,1);let dry=0,last=1;
  for(let s=from;s<peace;s++){const k=supply(s);if(!k){dry++;assert.ok(last,'never two running');assert.ok(sellers.every(v=>{const c=stock(v,s);return !c.barley&&!c.wheat&&!c.bread}))}last=k}assert.ok(dry>=3&&dry<=9,'dry days '+dry);assert.equal(supply(from-20),1);
  for(const gave of ['50,50,50,50,50,50','75,50,50,50,50,50','25,60,50,50,50,50'])for(const obols of [0,40,900]){
    const x=start({slot:from,obols}),{life}=x;life.flags['w:gave']=gave;x.host.quests.done=id=>id==='w-store';let row=0,lean=0;const lines=[];
    for(let s=from;s<peace;s++){const r=life.dawn();lines.push(...r.filter(r=>r.kind==='jar').map(r=>r.text));row=life.s.fed<1?row+1:0;lean+=life.s.fed<1;assert.ok(row<2,gave+' '+obols+' at '+s)}
    assert.match(lines[0],/^Day 7 of 40\. /);assert.equal(lines.at(-1),'Day 40 of 40. Myrto’s turned the jar upside down and swept it out with a feather.');assert.ok(lines.length>=6);assert.ok(lean>0,'a winter');
    assert.equal(lines.some(t=>t.includes('Mikon’s up again')),gave.includes(',60,'));
  }
});
test('a fish and an errand for bread, once a day each',()=>{
  const x=start({slot:slot('Gamelion',6,1),obols:0}),{life}=x;let fish=0;for(let i=0;i<8;i++){x.host.setHour(8);x.go(...winter.spots.river);const o=x.offers().find(o=>o.id==='dues:fish');o.act();fish+=life.stash.count('fish');assert.ok(!x.offers().some(o=>o.id==='dues:fish'));life.dawn()}assert.ok(fish>4);
  x.host.setHour(8);x.go(...winter.spots.oven);x.offers().find(o=>o.id==='dues:oven').act();assert.equal(life.stash.count('bread'),2);
  const y=start();y.go(...winter.spots.oven);assert.ok(!y.offers().some(o=>o.id==='dues:oven'),'only in the hungry winter');assert.ok(!siege(9));
});
test('on the second evening somebody says in time that the gates shut, and there is a bed inside',()=>{
  const x=start(),{life,host}=x;host.wayTo=(at,line)=>x.said.push(line);x.go(-380,-480);const hear=h=>{host.setHour(h);const n=x.said.length;life.notice({...host.pos,hour:h});return x.said.slice(n).join(' ')};
  assert.equal(hear(12),'');assert.match(hear(17.4),/stoa at the Agora/);assert.equal(hear(17.9),'');assert.match(hear(19),/He can sleep in the stoa/);
  x.go(...stoa);assert.ok(x.offers().some(o=>o.id==='sleep:stoa'),'as soon as the gates are shut');
});
test('the words keep the house style',()=>{
  const words=[...threads.flatMap(t=>[t.title,t.where,t.tell,t.more,t.pay,t.paid,t.home,t.work,t.delay,t.missed,t.later,t.bought]),...Object.values(expected),pawn.give,pawn.back,pawn.cold,pawn.mild].filter(Boolean);
  for(const t of words)assert.ok(!/[—–'"!]/.test(t)&&t.length<=330,t.length+' '+t);
});
test('the things and the errands stand on free ground',async()=>{
  const {prepareWorld}=await import('../tools/city-geometry.mjs'),{heightAt}=await import('../src/world/athens_heightfield.js'),{world}=await prepareWorld(),bad=[];
  for(const [n,x,z,r] of [...threads.map(t=>[t.id,...dues.place(t,10).thing,.3]),...Object.entries(winter.spots).map(([k,p])=>[k,...p,.3])])if(world.resolveCapsule(x,z,heightAt(x,z),r,1.75,null).hitCount)bad.push(n);
  assert.deepEqual(bad,[]);
});
