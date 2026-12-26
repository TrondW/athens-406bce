// The days between two lived days pay for what his hands did, and not for the
// bed. Whole years are lived here without a page. MONEY=1 prints the numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import {plugins} from '../src/life/plugins.js';
import {between,wage,piece,tonight,told,after,marks,MOST} from '../src/life/between.js';
import {START,slot,span} from '../src/life/calendar.js';
import {places} from '../src/life/trades/places.js';
import {trades,isOpen,PAID} from '../src/life/trades/index.js';
import * as house from '../src/life/home/index.js';
import {LAST} from '../src/life/home/stages.js';
import {night} from '../src/life/home/night.js';
import {clean,fresh} from '../src/life/state.js';
import {ways} from '../src/life/dues/index.js';
import {lifeHost} from './support/life-host.mjs';
const BOOK3=slot('Elaphebolion',12),BOOK5=slot('Maimakterion',1,1),show=(...a)=>process.env.MONEY&&console.log(...a),byId=new Map(places.map(p=>[p.id,p]));
const start=(from=START,obols=48)=>{const x=lifeHost({plugins});x.life.begin();x.life.s.slot=from;x.life.give({obols});x.host.settings={pressure:'full'};x.host.setHour(10);return x};
const do_=(x,id,score,how={})=>{const {life,host}=x,p=byId.get(id);host.setHour(id==='kiln'?18:id==='bread'?8:10);if(!isOpen(p,life))return;const d=life.mine('trades').day;if(d.slot===life.s.slot&&(d.paid.length>=PAID||d.paid.includes(id)))return;
  trades.ended(life,p,p.pieces[0],{paid:true,own:false,l:life.skill.level(p.skill),...how},score,{});if(life.screen)life.close()};
/** Live until a slot. act(x, lived day) is what he does; then he pays what he owes and builds when he can. */
function live(until,act=()=>{},{builds=false}={}){
  const x=start(),{life}=x,r={x,low:1e9,run:0,worst:0,done:null,master:null};
  for(let day=1;life.s.slot<until;day++){
    act(x,day);const m=life.mine('home');
    for(const d of [...life.s.debts])if(life.purse.can(d.obols))life.settle(d.id);
    if(ways.can(life))ways.pay(life);
    if(builds){
      if(day===6&&!life.flags['home:deed']){life.flags['home:deed']='parts';m.parts=10}
      if(day>6&&!m.building&&m.stage<LAST)house.begin(life,'workshop');
      if(m.building)house.lend(life,2);
    }
    life.dawn();r.low=Math.min(r.low,life.purse.obols);r.run=life.s.fed<1?r.run+1:0;r.worst=Math.max(r.worst,r.run);
    if(!r.done&&m.stage>=LAST)r.done=day;if(!r.master&&life.skill.level('clay')>=4)r.master=life.s.slot;
  }
  return r;
}

test('the best piece of the day sets the wage of the days that follow',()=>{
  const pays=f=>{const x=start();x.life.stash.add('barley',40,{force:true});f?.(x);const was=x.life.purse.obols,b=between(x.life),rep=x.life.dawn(),got=x.life.purse.obols-was;assert.equal(got,b.sum,JSON.stringify(rep));return got/b.days};
  assert.equal(pays(),1,'odd jobs');assert.equal(pays(x=>{x.life.flags['vouch:wheel']=true;x.life.s.job='wheel'}),2,'where they know him');
  assert.equal(pays(x=>do_(x,'wheel',.1)),2);assert.equal(pays(x=>do_(x,'wheel',.45)),3);
  for(const [score,least,most] of [[.7,4,5],[.95,5,6]])for(const skill of [0,30,50,100]){const n=pays(x=>{x.life.s.skill.clay=skill;do_(x,'wheel',score)});assert.ok(n>=least&&n<=most,score+' '+skill+' '+n)}
  assert.equal(pays(x=>{do_(x,'wheel',.9);do_(x,'paint',.4)}),5,'the best one, not the last');
  assert.equal(pays(x=>{do_(x,'wheel',.4);do_(x,'stele',.7)}),4);
  assert.equal(pays(x=>do_(x,'wheel',1,{paid:false})),1,'practice is practice');
  for(let s=0;s<=1;s+=.01)for(const l of [0,1,2,3,4])assert.ok(wage(s,l)<=MOST&&wage(s,l)>=2);
});
test('a piece from yesterday counts only over the new moon',()=>{
  const x=start();do_(x,'wheel',.9);x.life.dawn();assert.equal(piece(x.life),null);assert.equal(between(x.life).wage,1);
  const y=start(slot('Boedromion',30)),was=y.life.purse.obols;do_(y,'wheel',.9);assert.match(tonight(y.life),/new moon/);const paid=y.life.purse.obols-was;y.life.dawn();assert.ok(paid<8);
  assert.equal(between(y.life).wage,5);assert.equal(between(y.life).days,4);y.life.dawn();assert.equal(piece(y.life),null);
});
test('a handwork step of the story is a piece as well',async()=>{
  const {life}=start();life.works.Wheel=async()=>class{constructor(l,o,done){this.done=done}begin(){this.done(.9)}};await life.work('Wheel',{step:{}});assert.equal(piece(life).id,'wheel');assert.equal(between(life).wage,5);
});
test('building at home pays nothing, whatever he made',()=>{
  const x=start();x.life.mine('home').building=true;x.life.s.job='build';do_(x,'wheel',.9);assert.equal(between(x.life).sum,0);
});
test('hands learn by work and not in bed',()=>{
  const two=live(BOOK5,(x,d)=>{if(d<3)do_(x,'wheel',.9);if(x.life.flags['vouch:wheel'])x.life.s.job='wheel'}),clay=two.x.life.skill.of('clay');show('two pieces, then bed: clay',clay);
  assert.ok(clay<=21&&two.x.life.skill.level('clay')<=1,'clay '+clay);
  const most=live(BOOK5,(x,d)=>{if(d%4)do_(x,'wheel',.8)}),both=live(BOOK5,(x,d)=>{if(d%4){do_(x,'wheel',.75);do_(x,'paint',.75)}});show('a master’s hand at slot',most.master,both.master,'Book Three ends',BOOK3);
  for(const r of [most,both])assert.ok(r.master&&Math.abs(r.master-BOOK3)<=12,'a master at '+r.master);
});
test('who works every other day has his house by day 45 to 60; who sleeps does not before Book Five, and lives',()=>{
  const works=live(BOOK5,(x,d)=>{if(d%2){do_(x,'wheel',.75);do_(x,'stele',.7)}if(x.life.flags['vouch:wheel'])x.life.s.job='wheel'},{builds:true});
  const sleeps=live(BOOK5,()=>{},{builds:true}),known=live(BOOK5,(x,d)=>{if(d<3)do_(x,'wheel',.9);if(x.life.flags['vouch:wheel'])x.life.s.job='wheel'},{builds:true});
  show('house: works',works.done,'| sleeps',sleeps.done,'stage',sleeps.x.life.mine('home').stage,'purse',sleeps.x.life.purse.obols,'low',sleeps.low,'| known',known.done,known.x.life.mine('home').stage,'worst hunger',sleeps.worst,known.worst,'debts',sleeps.x.life.s.debts.length);
  assert.ok(works.done>=45&&works.done<=60,'day '+works.done);assert.equal(works.worst,0);
  for(const r of [sleeps,known]){assert.equal(r.done,null);assert.ok(r.low>=0&&r.worst<=1,'hungry '+r.worst)}
});
test('the siege pays what it paid, and no more for the new wage',()=>{
  const x=start(slot('Gamelion',12,1));do_(x,'stele',.95);assert.equal(between(x.life).wage,2);const y=start(slot('Gamelion',12,1));assert.equal(between(y.life).wage,1);
  y.life.mine('late').ship={out:y.life.s.slot,back:y.life.s.slot+99,obols:100,gets:150};const was=JSON.stringify(y.life.mine('late').ship);do_(y,'stele',.95);y.life.dawn();assert.equal(JSON.stringify(y.life.mine('late').ship),was,'a share is a share');
});
test('an old save keeps what it holds, and what he was paid for that day still counts',()=>{
  const old={...fresh(),open:true,slot:30,obols:777,job:'wheel',skill:{clay:100,sea:12},name:{potters:49},plug:{trades:{did:{wheel:{n:9,good:9,best:.9}},day:{slot:30,paid:['wheel'],own:[],tried:0}}}};delete old.made;
  const s=clean(JSON.parse(JSON.stringify(old)));assert.deepEqual([s.obols,s.job,s.skill.clay,s.skill.sea,s.name.potters],[777,'wheel',100,12,49]);assert.deepEqual(s.made,{slot:30,id:'wheel',score:.6});
  assert.equal(clean({...old,slot:31}).made,null);assert.equal(clean({...old,made:{slot:1,id:'wheel',score:'x'}}).made,null);assert.deepEqual(clean(JSON.parse(JSON.stringify(s))),s,'and it stays so');
  const x=lifeHost({plugins,state:{flags:{'vouch:wheel':true},done:[],step:{},life:s}});x.host.settings={pressure:'full'};x.life.start();assert.equal(between(x.life).wage,5);x.life.dawn();assert.equal(x.life.skill.of('clay'),100);assert.equal(between(x.life).wage,2);
  x.life.s.job='nobody knows it';assert.equal(between(x.life).wage,1);x.life.s.job='tester';x.life.s.made={slot:x.life.s.slot,id:'gone',score:1};assert.ok(between(x.life).wage>=1);x.life.dawn();
});
test('the evening and the morning say which piece brings what',()=>{
  const x=start(),{life}=x;assert.match(tonight(life),/hasn’t made anything today.*1 obol a day.*something good it’d be 4/);do_(x,'wheel',.7);
  assert.equal(tonight(life),'The pot he threw brings him 4 obols a day for the next five days.');assert.match(after(life),/4 obols a day/);assert.ok(x.said.some(t=>/For the days between that makes 4 obols a day/.test(t)));
  assert.equal(told(between(life)),'Throwing at Menon’s wheel, five days at 4 obols: 3 drachmas 2 obols. That was the pot he threw.');
  const rep=life.dawn();assert.ok(rep.some(r=>r.kind==='work'&&/the pot he threw/.test(r.text)));assert.match(life.dawn().find(r=>r.kind==='work').text,/have a piece of his own/);
  for(const p of places){life.s.made={slot:life.s.slot,id:p.id,score:.7};for(const t of [tonight(life),told(between(life))])assert.doesNotMatch(t,/[—–]|'|undefined|NaN/)}
  life.s.made=null;life.flags['vouch:wheel']=true;life.s.job=null;x.host.setHour(22);
  const flat=el=>[el.tag==='button'?'['+el.text+']':'',...el.kids.filter(k=>typeof k==='object').flatMap(flat)].filter(Boolean),page=night(life,{home:true,text:'',where:'home'}),words=()=>flat(page.el).join('');
  assert.match(words(),/Throwing pots for Menon/);assert.match(words(),/Odd jobs/);life.close();
  life.s.made={slot:life.s.slot,id:'wheel',score:.9};const p2=night(life,{home:true,text:'',where:'home'});assert.doesNotMatch(flat(p2.el).join(''),/Odd jobs/);life.close();
});
