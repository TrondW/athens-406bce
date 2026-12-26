// The page "Now" and the page of a morning: what he is in the middle of, and
// what the days brought. Every line has a cause in the save.
import test from 'node:test';
import assert from 'node:assert/strict';
import {lifeHost} from './support/life-host.mjs';
import {plugins} from '../src/life/plugins.js';
import {strands,house,work,person} from '../src/life/hud/now.js';
import {now} from '../src/life/hud/pages.js';
import {sorted,scene,dayPage} from '../src/life/home/night.js';
import {names} from '../src/life/hud/sketch.js';
import {date} from '../src/life/calendar.js';
import {neighbours} from '../src/life/people/neighbours.js';
import {places} from '../src/life/trades/places.js';
import {homeAt} from '../src/world/home-site.js';
const gate=homeAt(0,.75);
const start=(slot=6,obols=36)=>{const r=lifeHost({plugins,at:{x:gate[0],z:gate[1]}});r.life.begin();r.life.s.slot=slot;r.life.purse.earn(obols,'Pay');r.host.setHour(10);return r};
const nb=(life,id,o)=>life.mine('people').nb[id]={met:3,n:1,m:'',at:3,self:0,news:9,...o};
const fine=list=>{
  assert.deepEqual(list.map(t=>t.id),['house','work','person']);
  for(const t of list){assert(t.title&&t.text,t.id);const all=t.title+' '+t.text;assert(!/undefined|NaN|null|\b\d|!|—|  /.test(all.replace(/\d+ (obol|drachma)/g,'$1')),all);assert(/[.?]$/.test(t.text),all);assert(t.title.length<62&&t.text.length<250,all.length+' '+all);assert(names.includes(t.art[0]),t.art[0]);if(t.mark)assert(t.mark.name&&t.mark.at.every(Number.isFinite),all)}
};
test('before he has come ashore there are three honest lines and nothing to press',()=>{
  const {life}=lifeHost({plugins}),l=strands(life);fine(l);assert(l.every(t=>!t.mark));
});
test('on the first day the house next door, the wheel next door, and nobody yet',()=>{
  const {life}=start(),l=strands(life,()=>true);fine(l);
  assert.match(l[0].title,/ruin/);assert(l[0].mark);assert.match(l[1].title,/ has work until /);assert(l[1].mark);assert(!l[2].mark);
  assert.equal(house(life).mark,null,'a ruin he has not seen is not named');
});
test('the house: what is missing, what it costs, who helps, at every stage and in every state',()=>{
  const {life}=start(60,40),s=life.mine('home');life.flags['home:deed']='parts';
  for(let n=0;n<=7;n++)for(const choice of n<4?['']:['workshop','kiln','stall'])for(const building of n<7?[false,true]:[false])for(const hands of [0,99]){Object.assign(s,{stage:n,choice,building,hands});fine(strands(life))}
  Object.assign(s,{stage:1,choice:'',building:false,hands:0});let t=house(life).text;assert.match(t,/^Missing: /);assert.match(t,/more and he can begin/);assert.match(t,/Nobody’s helping yet/);
  life.name.add('potters',60,'x');life.purse.earn(2000,'x');t=house(life).text;assert.match(t,/he’s got that/);assert.match(t,/of the neighbours (is|are) helping/);
  s.building=true;assert.match(house(life).text,/Six days|days of work left/i);
  life.owe({id:'plot',to:'Nikostratos',obols:18,due:life.s.slot+1});assert.match(house(life).text,/due tomorrow/);
});
test('work: open now, open later, enough for a day, and night',()=>{
  const r=start(),{life,host}=r;assert.match(work(life).title,/until/);
  const m=life.mine('trades');m.day={slot:life.s.slot,paid:['wheel'],own:[],tried:1};assert(!/Menon/.test(work(life).title));assert.match(work(life).text,/one more today/);
  m.day.paid=['wheel','paint'];assert.match(work(life).title,/Enough/);assert.equal(work(life).mark,null);
  m.day={slot:-1,paid:[],own:[],tried:0};host.setHour(4.5);for(let h=0;h<24;h+=.5){host.setHour(h);for(let s=0;s<72;s+=5){life.s.slot=s;fine(strands(life,()=>true))}}
});
test('a person: a promise before a question, an answer before a promise, and always from the save',()=>{
  const {life}=start(20),of=m=>neighbours.find(m);const ask=of(n=>n.matter),bring=of(n=>n.matter?.bring&&n!==ask),to=of(n=>n.matter?.to),lend=of(n=>n.matter?.lend),news=of(n=>n.news?.length&&!n.matter)??of(n=>n.news?.length);
  assert.equal(person(life).mark,null);
  nb(life,ask.id);assert(person(life).title.includes(ask.name));
  nb(life,bring.id,{m:'yes'});assert.match(person(life).title,new RegExp('promised '+bring.name));
  life.satchel.add?.(Object.keys(bring.matter.bring)[0],9);
  nb(life,to.id,{m:'said'});assert.match(person(life).title,/answer/);
  life.mine('people').nb={};nb(life,lend.id,{m:'lent',at:0});assert.match(person(life).title,/owes him/);
  life.mine('people').nb={};nb(life,news.id,{news:0,m:'done'});assert.match(person(life).title,/news/);
  for(const n of neighbours)for(const m of ['','yes','said','lent','no','done']){if(m==='lent'&&!n.matter?.lend||m==='said'&&!n.matter?.to)continue;life.mine('people').nb={};nb(life,n.id,{m,news:0});fine(strands(life))}
});
test('the page itself holds the three lines on the first day and on the sixtieth',()=>{
  for(const slot of [6,20,60]){const {life}=start(slot),el={tag:'x',kids:now(life)},l=el.kids.find(k=>k.cls?.includes('strands'));assert.equal(l.kids.length,3);assert.equal(l.all(e=>e.tag==='canvas').length,3)}
});
test('a morning has an order: what happened, what it cost or brought, what waits',()=>{
  const {life}=start(12),d=date(12),rep=[{kind:'debt',text:'Two obols to X tomorrow.',waits:true},{kind:'food',text:'Bread for the days: three obols.',obols:-3},{kind:'home',text:'A neighbour worked on the house with you.'},{kind:'work',text:'Throwing at Menon’s wheel, five days: fifteen obols.',obols:15},{kind:'hunger',text:'The last days were lean ones.'}];
  const s=sorted(rep);assert.deepEqual([s.did.length,s.sums.length,s.waits.length],[1,3,1]);
  const page={kids:dayPage(life,d,rep)},text=page.kids.map(k=>k.text).join(' ');assert(text.indexOf('A neighbour')<text.indexOf('brought and cost')&&text.indexOf('brought and cost')<text.indexOf('What waits'));for(const r of ['Bread for the days','lean ones','Two obols to X'])assert(text.includes(r),r);
  assert.equal(scene(life,rep)[0],'build');life.s.job='wheel';assert.equal(scene(life,[rep[3]])[0],'wheel');assert.equal(scene(life,[])[0],'walk');
  for(const p of places)if(p.job){life.s.job=p.job.id;assert(names.includes(scene(life,[rep[3]])[0]),p.id)}
  assert(dayPage(life,d,[]).length>2);
});
