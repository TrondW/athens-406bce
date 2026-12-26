// How long it takes until he looks like the picture. Books one and two are played through, a lived day at a time, by one who has
// learnt a trade, one who carries for his money, one who only follows the story, and one who is careful with what he has. They pay the
// rent, eat, and buy clothes in the order in which the stalls tempt one, always keeping a month's rent back. MONEY=1 prints it.
// What the story itself pays is counted too (story-acts.js, pack-two.js), at the day on which its quest can be done.
import test from 'node:test';
import assert from 'node:assert/strict';
import {lifeHost} from './support/life-host.mjs';
import market from '../src/life/market/index.js';
import {wear as plugin} from '../src/life/wear/index.js';
import {byId,PICTURE} from '../src/life/wear/catalogue.js';
import {bookOf,inSeason} from '../src/life/wear/state.js';
import {canDraw} from '../src/game/hero-wear.js';
import {askOf,sellerOf} from '../src/life/wear/shops.js';
import {START,date,slot} from '../src/life/calendar.js';
import {goods} from '../src/life/goods.js';
import {things} from '../src/life/home/things.js';
import {sellers} from '../src/life/market/sellers.js';
import * as two from '../src/game/pack-two.js';
import {quests as story} from '../src/game/story-acts.js';
globalThis.document??={activeElement:null};
const RENT=18,KEEP=20,trades={id:'stand-in',jobs:[{id:'carrier',name:'Carrying'},{id:'skilled',name:'A trade'}]},show=process.env.MONEY;
// What tempts one, in the order in which it hangs there and can be paid for; the thrifty one buys nothing but what is in the picture.
const ORDER=['b-woven','f-laced','h-red','t-cream','s-staff','b-blue','m-madder'],WORKER=['b-woven','f-laced','h-red','t-work','s-staff','b-leather','t-cream','b-blue','m-madder'],STORY=['b-woven','t-work','h-red','s-staff','f-laced','b-blue','t-cream','m-madder'],THRIFTY=['b-woven','f-laced','t-cream','s-staff','m-madder'],END1=slot('Maimakterion',12),END2=slot('Poseideon',30);
/** What a story quest brings in silver, spread over its book. */
const pays=list=>list.reduce((n,q)=>n+(q.reward?.obols??0)+(q.steps??[]).reduce((m,s)=>m+(s.reward?.obols??0),0),0);
function play({job=null,hand=0,house=false,order=ORDER,until=END2+30,keep=KEEP,spare=RENT}={}){
  const {life,host}=lifeHost({plugins:[market,trades,plugin]});life.begin();life.s.slot=START;life.give({obols:48});life.s.job=job;host.settings={pressure:'full'};
  const got={},money=[],rooms=house?things.filter(t=>t.stage<=2).sort((a,b)=>a.obols-b.obols):[];let turn=0;const inOne=pays(story)/(END1-START),inTwo=pays(two.quests)/(END2-END1);let part=0,hungry=0;
  for(;life.s.slot<until;){
    host.setHour(10);const s=life.s.slot;if(date(s).index===3)life.owe({id:'rent',to:'the landlord',obols:RENT+(life.s.debts.find(d=>d.id==='rent')?.obols??0)});
    if(hand){life.purse.earn(hand,'By hand');life.made(job,hand<10?.5:.9)}
    part+=s<END1?inOne:s<END2?inTwo:0;if(part>=1){life.purse.earn(Math.floor(part),'The story');part-=Math.floor(part)}
    // Barley for the days between, as whoever plays with his head does.
    const M=life.market,g=sellers.find(x=>x.sells.barley),larder=()=>Object.entries(life.stash.all).reduce((n,[id,k])=>n+(goods[id].feeds??0)*k,0);
    while(larder()<6&&M.left(g,'barley')&&life.purse.obols>M.cost(g,'barley',1)+4){if(!M.buy(g,'barley',1,M.cost(g,'barley',1)))break;life.satchel.move(life.stash,'barley',1)}
    for(const q of [...life.s.debts])if(date(s).due&&life.purse.can(q.obols))life.settle(q.id);
    const next=order.map(id=>byId.get(id)).find(w=>!life.wear.owns(w.id)&&inSeason(w,s));
    // Whoever builds as well lets the house and himself take turns.
    if(rooms.length&&turn%2===0){if(life.purse.obols>=rooms[0].obols+keep){life.purse.pay(rooms.shift().obols,'The house');turn++}}
    else if(next){turn++;const c=Math.min(...next.from.map(f=>askOf(next,sellerOf(f),s)));if(life.purse.obols>=c+(c>30?keep:spare)){life.purse.pay(c,next.name);life.wear.get(next.id,'');life.wear.put(next.id);got[next.id]=s}else turn--}
    life.dawn();if(life.s.fed<1)hungry++;money.push(life.purse.obols);
  }
  return {got,money,hungry,life,at:s=>money[s-START]};
}
const say=(n,r)=>{if(show)console.log(n.padEnd(22),Object.entries(r.got).map(([id,s])=>id+' day '+(s-START+1)+' (book '+bookOf(s)+')').join(', '),'| end of one',r.at(END1),'ob, of two',r.at(END2),'| hungry',r.hungry)};
/** On which day ashore he had it, or Infinity; and the longest time without anything new until then. */
const day=(r,id)=>id in r.got?r.got[id]-START+1:Infinity,gap=(r,until)=>{const d=[1,...Object.values(r.got).map(s=>s-START+1)].filter(d=>d<=until).sort((a,b)=>a-b);let m=0;for(let i=1;i<d.length;i++)m=Math.max(m,d[i]-d[i-1]);return m};
test('one who earns well: a rung every two or three days, the cream tunic on day five or six, the staff on day eight, the red mantle on day twelve to fourteen',()=>{
  const r=play({job:'skilled',hand:12});say('earns well',r);assert.equal(day(r,'b-woven'),1);assert.ok(day(r,'t-cream')>=5&&day(r,'t-cream')<=6,'cream on day '+day(r,'t-cream'));assert.equal(day(r,'s-staff'),8);
  assert.ok(day(r,'m-madder')>=12&&day(r,'m-madder')<=14,'red on day '+day(r,'m-madder'));assert.ok(gap(r,14)<=3,'nothing new for '+gap(r,14)+' days');assert.equal(r.hungry,0);
});
test('one who carries: a working tunic in the first week, the staff on day eight, the cream one towards the end of book one, the red mantle in book two',()=>{
  const r=play({job:'carrier',hand:5,order:WORKER});say('carries',r);assert.equal(day(r,'b-woven'),1);assert.ok(day(r,'t-work')<=7);assert.equal(day(r,'s-staff'),8);
  assert.ok(day(r,'t-cream')>=11&&r.got['t-cream']<=END1,'cream on day '+day(r,'t-cream'));assert.equal(bookOf(r.got['m-madder']),2);assert.ok(gap(r,END1-START)<=5,'nothing new for '+gap(r,END1-START)+' days');assert.equal(r.hungry,0);assert.ok(r.money.every(n=>n>=0));
});
test('one who only follows the story has a better tunic, whatever he buys first, by the end of book two at the latest',()=>{
  const r=play({order:STORY});say('story only',r);assert.ok(day(r,'t-work')<=6,'on day '+day(r,'t-work'));assert.ok(Object.keys(r.got).length>=4);assert.equal(r.hungry,0);assert.ok(r.money.every(n=>n>=0));
  // Sandals first, or the cap: then he waits longer, and still has the money for it once in the first two books, to the last obol but two.
  for(const o of [['b-woven','f-laced','t-work'],['b-woven','f-laced','h-red','t-work'],['f-laced','t-work']]){const q=play({order:o,spare:2});say('story, '+o[0]+' first',q);assert.ok(q.got['t-work']<END2,o.join()+': on day '+day(q,'t-work'))}
});
test('one who is careful with money buys nothing but the picture, keeps two months’ rent back, and comes to it as well',()=>{
  const r=play({job:'carrier',hand:5,order:THRIFTY,keep:2*RENT});say('careful',r);assert.ok(day(r,'t-cream')<=END1-START,'cream on day '+day(r,'t-cream'));assert.ok(r.got['m-madder']<=END2,'red on day '+day(r,'m-madder'));assert.ok(r.at(END1)>=2*RENT);assert.equal(r.hungry,0);
});
test('there is no day on which nothing hangs there that he could wish for, from the first to the end of book two',()=>{
  const all=[...byId.values()].filter(w=>w.price&&w.from.length&&canDraw(w.id));for(let s=START;s<END2;s++)assert.ok(all.filter(w=>inSeason(w,s)).length>=5);
  // What comes new to the stalls in book one: never more than five days without.
  const days=[...new Set(all.map(w=>{let s=START;while(!inSeason(w,s))s++;return s-START+1}))].sort((a,b)=>a-b).filter(d=>d<=19);for(let i=1;i<days.length;i++)assert.ok(days[i]-days[i-1]<=5,days.join());
});
test('one who carries, furnishes his house and does not freeze in between: the cream tunic at the end of book one, the red cloak late in book two or in book three',()=>{
  const r=play({job:'carrier',hand:5,house:true,until:END2+60,order:['b-woven','f-laced','t-work','m-old','s-staff','t-cream','m-madder']});say('carries, and builds',r);assert.ok(r.got['b-woven']-START<=2);assert.ok(r.got['t-cream']>=START+8&&r.got['t-cream']<=END1+3,'cream on day '+(r.got['t-cream']-START));assert.ok(r.got['m-madder']>END1+2&&r.got['m-madder']<=END2+12,'red on day '+(r.got['m-madder']-START));
});
test('after the picture there is still something to want',()=>{
  const all=play({job:'skilled',hand:12,order:[...ORDER,'t-sea','f-boots','m-winter','m-white','t-fine'],until:END2+60});say('and goes on buying',all);assert.ok(Object.keys(all.got).length>=8,'there is still something to want in book three');assert.ok(!('t-fine' in all.got)||all.got['t-fine']>END2);
});
test('one who does nothing by hand wears the sack for long, and nothing is closed to him for it',()=>{
  const r=play({});say('nothing by hand',r);assert.ok(!r.got['m-madder']||r.got['m-madder']>END1);assert.ok(r.money.every(n=>n>=0));
});
test('the picture costs what a good month brings, and more than anything he has at the beginning',()=>{
  const sum=Object.values(PICTURE).filter(id=>byId.get(id).price).reduce((n,id)=>n+byId.get(id).price,0);assert.ok(sum>=220&&sum<=300,sum);
});
