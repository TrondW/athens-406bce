// Money, days, goods, a name and debts: the ground that everything else in
// his life stands on.
import test from 'node:test';
import assert from 'node:assert/strict';
import {say,coins,short} from '../src/life/money.js';
import {date,slot,months,START,sayDate} from '../src/life/calendar.js';
import {goods} from '../src/life/goods.js';
import {clean,fresh as freshLife} from '../src/life/state.js';
import {clean as cleanSave,fresh} from '../src/game/save.js';
import {ranks} from '../src/life/name.js';
import {faults} from '../src/game/quests.js';
import {all,clashes} from '../src/game/packs.js';
import {quests as story} from '../src/game/story-acts.js';
import {lifeHost} from './support/life-host.mjs';

test('money is counted in obols and paid in owls, drachmas and small silver',()=>{
  assert.equal(say(1),'1 obol');assert.equal(say(6),'1 drachma');assert.equal(say(27),'4 drachmas 3 obols');assert.equal(short(27),'4 dr 3 ob');assert.equal(say(0),'0 obols');
  for(const n of [0,1,5,6,23,24,25,601]){const c=coins(n);assert.equal(c.owl*24+c.drachma*6+c.half*3+c.obol,n)}
});
test('the year has twelve months of six lived days and ends in "old and new"',()=>{
  assert.equal(sayDate(START),'12 Metageitnion');assert.equal(date(START).bce,406);assert.equal(date(slot('Gamelion',12)).bce,405);assert.equal(date(slot('Hekatombaion',1,1)).archon,'Alexias');
  assert.equal(date(slot('Mounichion',18,1)).bce,404);
  assert.equal(months.length,12);assert.ok(date(5).due&&date(6).newMoon&&!date(5).newMoon);
});
test('days pass, however the hours go by, and never backwards',()=>{
  const {life,host,live}=lifeHost();life.begin();const from=life.s.slot;
  live(24);assert.equal(life.s.slot,from+1);live(48);assert.equal(life.s.slot,from+3);
  host.setHour(23);life.update(1);host.setHour(6.5);life.update(1);assert.equal(life.s.slot,from+4,'slept');
  host.setHour(6.2);life.update(1);assert.equal(life.s.slot,from+4,'a small step back is not a day');
  life.sleep();life.update(1);
  life.notBefore(from+20);assert.equal(life.s.slot,from+20);life.notBefore(from);assert.equal(life.s.slot,from+20);
});
test('the days between are worked and eaten through in one night, and nobody starves on the screen',()=>{
  const jobs=[{id:'quay',name:'Carrying on the grain quay',skill:'body',circle:'harbour'}],{life}=lifeHost({plugins:[{id:'t',jobs,mouths:()=>1}]});life.begin();life.give({obols:20,goods:{fish:1}});life.s.job='quay';
  life.made('quay',.5);const report=life.dawn();assert.equal(report[0].obols,15);assert.ok(report.some(r=>r.kind==='food'));assert.equal(life.s.fed,1);assert.ok(life.skill.of('body')>0&&!life.satchel.has('fish'));
  const before=life.purse.obols;life.s.job=null;while(life.purse.obols>0)life.dawn();assert.ok(before>0);life.dawn();life.dawn();assert.ok(life.s.fed<1);assert.ok(life.purse.obols>=0);
  life.stash.add('barley',9,{force:true});const n=life.purse.obols,rep=life.dawn();assert.equal(life.s.fed,1);assert.ok(life.purse.obols>=n&&!rep.some(r=>r.kind==='food'),'a full larder costs nothing');
});
test('nobody pays with what he does not have',()=>{
  const {life}=lifeHost();life.give({obols:48});assert.equal(life.purse.obols,48);assert.equal(life.purse.pay(50,'a cloak'),false);assert.equal(life.purse.obols,48);
  assert.ok(life.purse.pay(48,'a cloak'));assert.equal(life.purse.obols,0);life.give({obols:-5});assert.equal(life.purse.obols,0);assert.equal(life.s.accounts.length,2);
});
test('a satchel holds what a man can carry, and a basket makes it more',()=>{
  const {life}=lifeHost();assert.equal(life.satchel.add('barley',9),3);assert.ok(life.satchel.weight<=12);life.give({goods:{basket:1}});
  assert.ok(life.canCarry>=20);assert.ok(life.satchel.add('barley',2)>0);assert.equal(life.satchel.take('barley',50),false);
  assert.equal(life.satchel.move(life.stash,'barley',2),2);assert.equal(life.stash.count('barley'),2);
});
test('food is eaten oldest first, and what is left of a bag is not lost',()=>{
  const {life}=lifeHost();life.give({goods:{barley:1,fish:1}});
  assert.equal(life.feed(life.satchel,1),0);assert.ok(!life.satchel.has('fish')&&life.satchel.has('barley'));
  for(let i=0;i<4;i++)assert.equal(life.feed(life.satchel,1),0,'day '+i);assert.equal(life.feed(life.satchel,1),1,'then nothing is left');
});
test('what is owed falls due on the old and new day, grows, and is remembered',()=>{
  const {life}=lifeHost();life.begin();life.give({name:{market:20}});life.owe({id:'rent',to:'Myrto',obols:20});
  const due=life.s.debts[0].due;assert.ok(date(due).due);while(life.s.slot<=due)life.dawn();
  assert.equal(life.s.debts[0].obols,22);assert.ok(life.name.of('market')<20);
  life.give({obols:30});const had=life.purse.obols;assert.ok(life.settle('rent'));assert.equal(life.s.debts.length,0);assert.equal(life.purse.obols,had-22);
});
test('a good name grows more slowly the better it is, and harm counts in full',()=>{
  const {life}=lifeHost();const first=life.name.add('potters',10,'helped');for(let i=0;i<30;i++)life.name.add('potters',10);
  assert.equal(first,10);assert.ok(life.name.of('potters')<=100&&life.name.of('potters')>80);assert.ok(life.name.add('potters',-10)===-10);
  assert.ok(ranks.every((r,i)=>!i||r.at>ranks[i-1].at));assert.equal(life.name.now,ranks[life.name.rank]);
});
test('quests can wait for a life, for work well done, and not for ever',()=>{
  const quests=[{id:'a',side:true,title:'A',days:2,late:{name:{market:-5}},steps:[{id:'x',do:'life',want:{goods:{bread:2}},task:'Buy bread',reward:{obols:3}},{id:'y',do:'work',work:'Knead',at:[0,0],prompt:'Knead',need:.5,task:'Knead',lesson:'bread'}],reward:{name:{market:8}}},
    {id:'b',title:'B',when:{day:START+3},steps:[{id:'x',do:'go',at:[0,0],r:3,task:'Go'}]}];
  assert.deepEqual(faults(quests),[]);
  const {life,quests:Q,state}=lifeHost({quests,lessons:new Map([['bread',{title:'Bread'}]])});life.begin();Q.begin();assert.ok(!Q.active().length);
  Q.start('a');Q.tick({x:0,z:0,hour:9});assert.equal(Q.step('a').id,'x');life.give({goods:{bread:2}});Q.tick({x:0,z:0,hour:9});assert.equal(Q.step('a').id,'y');assert.equal(life.purse.obols,3);
  assert.equal(Q.did('work','Knead',.2),false);assert.ok(Q.did('work','Knead',.8));assert.ok(Q.done('a'));assert.equal(life.name.of('market'),8);assert.deepEqual(life.s.lessons,['bread']);
  for(let i=0;i<3;i++){life.dawn();Q.begin()}assert.equal(Q.active()[0]?.id,'b');
  const two=lifeHost({quests});two.life.begin();two.life.give({name:{market:20}});two.quests.start('a');for(let i=0;i<3;i++)two.life.dawn();assert.ok(!two.quests.active().some(q=>q.id==='a'));assert.equal(two.life.name.of('market'),15);assert.ok(two.state.flags['a:late']);
});
test('a save survives being written, read and damaged',()=>{
  const {life,state}=lifeHost();life.begin();life.give({obols:9,goods:{bread:1},name:{gods:4},news:'A ship is in.'});life.owe({id:'x',to:'Pasion',obols:12});
  const back=cleanSave(JSON.parse(JSON.stringify(state)));assert.deepEqual(back.life,JSON.parse(JSON.stringify(state.life)));
  assert.equal(cleanSave({...fresh()}).life,undefined);
  for(const raw of [null,3,{v:1,obols:-4,goods:{bread:'x',__proto__:{a:1}},slot:1e9,name:{potters:900},debts:[1,{obols:NaN}],plug:[],book:'no'},{v:9}]){const c=clean(raw);assert.equal(c.v,1);assert.ok(c.obols>=0&&c.slot<=2000);assert.ok((c.name.potters??0)<=100);assert.deepEqual(c.debts,[])}
  assert.deepEqual(clean(undefined),freshLife());
});
test('goods and packs hang together',()=>{
  for(const [id,g] of Object.entries(goods)){assert.ok(g.name&&g.greek&&g.unit&&g.text&&g.price>0&&g.weight>=0&&g.kind,id);if(g.kind==='food')assert.ok(g.feeds>0,id)}
  assert.deepEqual(clashes(),[]);assert.deepEqual(faults([...story,...all.quests],{...Object.fromEntries(story.flatMap(q=>q.steps).filter(s=>s.scene).map(s=>[s.scene,{who:[]}])),...all.scenes}),[]);
});
