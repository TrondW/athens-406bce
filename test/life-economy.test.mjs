// Forty lived days of a lazy, a steady and a busy man, and of one who does
// nothing but carry goods up from the harbour. Nobody is ruined without a way
// out, nobody grows rich by going round in a circle. MONEY=1 prints the numbers.
import test from 'node:test';
import assert from 'node:assert/strict';
import {goods} from '../src/life/goods.js';
import {START,date} from '../src/life/calendar.js';
import {siege,lot} from '../src/life/market/prices.js';
import {sellers,byId,open} from '../src/life/market/sellers.js';
import {begin,argue,worth} from '../src/life/market/haggle.js';
import market from '../src/life/market/index.js';
import {lifeHost} from './support/life-host.mjs';
// The trades are another part of the game. These stand in for them at the wages of the design:
// whoever works by hand makes a piece a day, the busy man a fine one, and the days between pay for it.
const trades={id:'stand-in',jobs:[{id:'carrier',name:'Carrying'},{id:'skilled',name:'A trade'}]};
const RENT=18,DAYS=40,show=process.env.MONEY;
function live({job=null,byHand=0,shop=()=>{},trade=null,start=START,days=DAYS,obols=48,rent=true}){
  const x=lifeHost({plugins:[market,trades]}),{life,host}=x;life.begin();life.s.slot=start;life.give({obols});life.s.job=job;host.settings={pressure:'full'};
  const log=[],r={low:1e9,hungry:0,grants:0,gain:0,most:0,loans:0};
  for(let d=0;d<days;d++){
    host.setHour(10);const slot=life.s.slot;if(rent&&date(slot).index===3)life.owe({id:'rent',to:'the landlord',obols:RENT+(life.s.debts.find(d=>d.id==='rent')?.obols??0)});
    if(byHand){life.purse.earn(byHand,'By hand');life.made(job,byHand<10?.5:.9)}
    const was=life.purse.obols;if(trade)trade(life,r);r.most=Math.max(r.most,life.purse.obols-was);r.gain+=life.purse.obols-was;
    shop(life);
    for(const q of [...life.s.debts])if(date(life.s.slot).due&&life.purse.can(q.obols))life.settle(q.id);
    const rep=life.dawn();r.grants+=rep.filter(e=>/two obols/.test(e.text)).length;if(life.s.fed<1)r.hungry++;r.low=Math.min(r.low,life.purse.obols);log.push(life.purse.obols);
  }
  r.end=life.purse.obols;r.debt=life.s.debts.reduce((n,d)=>n+d.obols,0);r.log=log;r.life=life;return r;
}
/** Buys a sack of barley when the larder is low, and something for the house. */
const cook=(want=6,extra=[])=>life=>{
  const M=life.market,feeds=()=>Object.entries(life.stash.all).reduce((n,[id,k])=>n+(goods[id].feeds??0)*k,0),s=byId.get('kallisto').sells.barley?byId.get('kallisto'):sellers.find(s=>s.sells.barley);
  while(feeds()<want&&M.left(s,'barley')&&life.purse.obols>M.cost(s,'barley',1)+RENT){if(!M.buy(s,'barley',1,M.cost(s,'barley',1)))break;life.satchel.move(life.stash,'barley',1)}
  for(const id of extra){const t=sellers.find(t=>t.sells[id]);if(t&&!life.stash.has(id)&&life.purse.obols>M.cost(t,id,1)+40&&M.left(t,id)&&M.buy(t,id,1,M.cost(t,id,1))&&life.satchel.has(id))life.satchel.move(life.stash,id,1)}
};
/** The best he can do by carrying, on one trip a day in the best direction, bargaining well on both sides. */
const greedy=talk=>(life,r)=>{
  const M=life.market;let best=null;
  const down=(sum,s,mode)=>{if(!talk||s.deals==='fixed'||sum<6)return sum;const g=begin({fair:sum,seller:s,skill:4,mode,name:60});for(const k of ['harbour','bulk','regular','friend',...s.likes])if(!g.over)argue(g,k);return mode==='buy'?Math.min(sum,g.ask):Math.max(sum,g.ask)};
  for(const [from,to] of [['port','city'],['city','port']])for(const id of Object.keys(goods))for(const a of sellers.filter(s=>(s.place??'city')===from&&s.sells[id]))for(const b of sellers.filter(s=>(s.place??'city')===to&&s.buys[id])){
    const max=Math.min(M.left(a,id),M.takes(b,id),goods[id].home?0:life.satchel.fits(id,99));for(const n of new Set([1,2,lot(id),lot(id)*2,max])){if(!(n>0)||n>max)continue;const cost=down(M.cost(a,id,n),a,'buy'),got=down(M.give(b,id,n),b,'sell');if(M.canPay(a,cost)&&(!best||got-cost>best.gain))best={gain:got-cost,a,b,id,n,cost,got}}}
  if(best?.gain>0&&M.buy(best.a,best.id,best.n,best.cost))M.sell(best.b,best.id,best.n,best.got);
};
const line=(name,r)=>{if(show)console.log(name.padEnd(26),'end',r.end,'ob =',Math.round(r.end/6),'dr | lowest',r.low,'| hungry',r.hungry,'| grant',r.grants,'| rent owed',r.debt,'| trade a day',(r.gain/DAYS).toFixed(1),'best',r.most)};

test('forty days of a lazy man: poor, sometimes hungry, never without a way out',()=>{
  const r=live({});line('lazy',r);assert.ok(r.end<60);
  // The way out: from the worst of it one month of carrying puts him on his feet, rent and all.
  const s=r.life;s.s.job='carrier';for(let d=0;d<12;d++){for(const q of [...s.s.debts])if(s.purse.can(q.obols))s.settle(q.id);s.dawn()}
  if(show)console.log('  twelve days of carrying later',s.purse.obols,'ob, owed',s.s.debts.reduce((n,d)=>n+d.obols,0));assert.ok(s.purse.obols>=12&&s.s.fed===1);
  assert.ok(r.log.every(n=>n>=0));
});
test('forty days of a steady man: rent paid, fed, and enough over to furnish a room',()=>{
  const r=live({job:'carrier',byHand:5,shop:cook(6,['stool','lamp','cloak','jar'])});line('steady',r);assert.equal(r.hungry,0);assert.equal(r.grants,0);assert.equal(r.debt,0);assert.ok(r.end>=60&&r.end<900,r.end);
});
test('forty days of a busy man: a house in reach, and not three',()=>{
  const r=live({job:'skilled',byHand:12,trade:greedy(true),shop:cook(6,['stool','lamp','cloak','jar'])});line('busy, and trades each day',r);assert.equal(r.hungry,0);
  const w=live({job:'skilled',byHand:12,shop:cook(6)});line('busy, no trading',w);
  // 190 drachmas is what the house costs in all, with its ground.
  assert.ok(w.end>=600&&w.end<=1500,w.end);assert.ok(r.end<=1140*1.5,r.end);
});
test('nobody grows rich by going up and down between harbour and city',()=>{
  const a=live({trade:greedy(false)});line('only trades, asks nobody',a);const b=live({trade:greedy(true)});line('only trades, bargains',b);const c=live({trade:greedy(true),obols:1200});line('the same, with 200 dr',c);
  for(const r of [a,b,c])assert.ok(r.gain/DAYS<=40,'a day '+r.gain/DAYS);
  assert.ok((c.gain-b.gain)/DAYS<20,'money alone does not make money');
});
test('through the siege: dear bread, and whoever has laid in barley lives on it',()=>{
  const from=START+60;let first=from;while(siege(first)<1)first++;
  const none=live({job:'carrier',start:first,days:24,obols:90,rent:false}),laid=live({job:'carrier',start:first,days:24,obols:90,rent:false,shop:life=>{if(!life.flags.laid){life.flags.laid=true;life.stash.add('barley',16,{force:true})}}});
  line('siege, nothing laid in',none);line('siege, barley laid in',laid);assert.ok(laid.end>=none.end+30);assert.ok(none.log.every(n=>n>=0)&&laid.hungry<=none.hungry);
});
