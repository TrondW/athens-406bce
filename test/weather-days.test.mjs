// The weather of the lived days follows the calendar, and the same day always has the same.
import test from 'node:test';import assert from 'node:assert/strict';
import {kind,kinds,plan,weatherAt,fell,snow} from '../src/life/weather/days.js';
import {asked} from '../src/life/weather/index.js';
import {createShelter} from '../src/core/weather_system.js';
import {slot,PER,START} from '../src/life/calendar.js';
import {all} from '../src/game/packs.js';
const LAST=slot('Mounichion',30,1),days=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i),wet=s=>fell(s)>.2;

test('the same day has the same weather, whoever asks and when',()=>{
  const a=JSON.stringify(days(START,LAST).map(s=>[kind(s),weatherAt(s,9),weatherAt(s,15.5)]));
  for(let s=LAST;s>=START;s--)weatherAt(s,20);
  assert.equal(JSON.stringify(days(START,LAST).map(s=>[kind(s),weatherAt(s,9),weatherAt(s,15.5)])),a);
});
test('August is dry, the first heavy rain comes with Pyanopsion, and most days have sun in every season',()=>{
  for(const s of days(START,slot('Boedromion',30)))assert.ok(!wet(s)||fell(s)<1,s+' '+kind(s));
  assert.ok(fell(slot('Pyanopsion',1))>1.5);
  const sunny=list=>list.filter(s=>[8,10,12,14,16].filter(h=>weatherAt(s,h).grey<.5).length>=3).length/list.length;
  const winter=[0,1].flatMap(y=>days(slot('Maimakterion',1,y),slot('Anthesterion',30,y)));
  assert.ok(sunny(winter)>.55,'sun in winter '+sunny(winter));assert.ok(sunny(days(START,slot('Boedromion',30)))>.9);
  const rainy=winter.filter(wet).length/winter.length;assert.ok(rainy>.2&&rainy<.5,'rain in winter '+rainy);
  const grey=s=>[8,10,12,14,16].every(h=>weatherAt(s,h).grey>.5);
  assert.ok(days(START,LAST).filter(s=>grey(s)&&grey(s+1)).length<=1);
});
test('it changes within the day without a step, and dry is quite dry',()=>{
  for(const s of days(START,LAST)){
    let was=weatherAt(s,4);
    for(let h=4.02;h<27.99;h+=.02){
      const w=weatherAt(s,h>=24?h-24:h);
      for(const k of ['rain','grey','cloud','mist','wind','wet','pool']){assert.ok(w[k]>=0&&w[k]<=(k==='wind'?2:1),k+' '+w[k]);assert.ok(Math.abs(w[k]-was[k])<.16,s+' '+kind(s)+' '+k+' at '+h.toFixed(2)+': '+was[k].toFixed(2)+' '+w[k].toFixed(2))}
      assert.ok(w.grey>=w.rain);was=w;
    }
    if(!plan(s).rain.length&&!plan(s-1).rain.length)for(const h of [6,12,20])for(const k of ['rain','wet','pool'])assert.equal(weatherAt(s,h)[k],0);
  }
});
test('snow lies on the mountains now and then in deep winter, never in summer',()=>{
  const all=days(START,LAST),with_=all.filter(s=>snow(s)>0);assert.ok(with_.length>=3&&with_.length<=16,String(with_.length));
  for(const s of with_)assert.ok([5,6,7].includes(Math.floor(s%72/PER)));
});
test('the days of the books have the weather they were written with',()=>{
  const list=all.quests??[];let n=0;
  for(const q of list)for(const k of [q.sky,...q.steps.map(s=>s.sky)])if(k){n++;assert.ok(kinds.includes(k),q.id+': '+k)}
  assert.ok(n>=7,String(n));
  const life=(id,step,since)=>{const q=list.find(q=>q.id===id);return {s:{slot:30,since:{[id]:since}},host:{quests:{active:()=>[q],step:()=>q.steps.find(s=>s.id===step)??q.steps[0]}}}};
  assert.equal(asked(life('b2-wall','heap',30)),'after');assert.equal(asked(life('b2-wall','heap',28)),undefined);assert.equal(asked(life('b2-temple','dawn',29)),'dawnrain');
  assert.ok(weatherAt(slot('Maimakterion',6),23).rain>.8,'the night in which the wall came down');
  assert.ok(weatherAt(26,17.2,'after').grey<.1,'the light has gone yellow over the new wall');
});
test('no rain falls under a roof',()=>{
  const s=createShelter((x,z)=>x>100&&x<110&&z>200);s.update(104,204);assert.ok(s.here);
  assert.equal(s.at.x,88);const cell=(x,z)=>s.map.image.data[(z-s.at.y)*32+x-s.at.x];
  assert.equal(cell(105,205),255);assert.equal(cell(95,205),0);
  s.update(124,204);for(let i=0;i<9;i++)s.update(124,204);assert.ok(!s.here);
});
test('what the evening and the morning say of the weather was so',async()=>{
  const {morning,sentence}=await import('../src/life/weather/marks.js'),{snow,fell}=await import('../src/life/weather/days.js');
  const life=(s,slept='home')=>({s:{slot:s,slept,since:{},job:null},host:{quests:{active:()=>[]}}});let lines=0,rains=0,whites=0;
  for(let s=8;s<130;s++){
    const e=sentence(life(s)),m=morning(life(s),{stage:2,slept:'home'});
    if(e&&/snow/.test(e))assert.ok(snow(s)>0,e);
    if(e&&/rained|first rain/.test(e)){rains++;assert.ok(fell(s,5.5,20)>.5,s+e)}
    if(m&&/rained in the night/.test(m))assert.ok(fell(s-1,20,28)+fell(s,4,6.4)>.45,m);
    if(m&&/snow on Parnes/.test(m)){whites++;assert.ok(snow(s)>0&&!snow(s-1))}
    lines+=!!m;
  }
  assert.ok(rains>5&&rains<30,'rains '+rains);assert.ok(whites>=1&&whites<6,'snow '+whites);assert.ok(lines>5&&lines<50,'mornings '+lines);
  assert.match(morning(life(slot('Maimakterion',12)),{stage:0,slept:'home'}),/awning/);
});
