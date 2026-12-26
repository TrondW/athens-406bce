// The house next door: what it costs, that it can be built and paid for in a
// year, who lives in it, the end of the day, the work and the four tasks.
import test from 'node:test';
import assert from 'node:assert/strict';
import {home,clean,fresh,begin,lend,missing,cook,rest} from '../src/life/home/index.js';
import {stages,LAST,PARTS,PART,cost,need,household} from '../src/life/home/stages.js';
import {things} from '../src/life/home/things.js';
import {told,ahead,feast,feasts,night,cleanDay} from '../src/life/home/night.js';
import {months,slot,date} from '../src/life/calendar.js';
import {goods} from '../src/life/goods.js';
import * as pack from '../src/game/pack-home.js';
import {faults} from '../src/game/quests.js';
import {all,clashes} from '../src/game/packs.js';
import {works} from '../src/life/plugins.js';
import {homeAt,inHome,onPlot} from '../src/world/home-site.js';
import {lifeHost} from './support/life-host.mjs';
globalThis.document??={activeElement:null};
const flat=pack.quests.map(q=>({...q}));
const start=(o={})=>{const g=lifeHost({plugins:[home],works,quests:flat,lessons:new Map(Object.entries(pack.lessons)),scenes:pack.scenes,...o});g.life.begin();return g};
const own=g=>{g.state.flags['home:deed']='parts';return g.life.mine('home')};

test('a stage is paid once, takes hands, and stands the morning after',()=>{
  const g=start(),{life}=g,s=own(g);life.give({obols:100});const price=cost(1);
  assert.ok(begin(life));assert.equal(life.purse.obols,100-price);assert.equal(begin(life),false,'one thing at a time');
  assert.equal(home.stage(life),0);life.dawn();assert.equal(home.stage(life),0,'nobody built it');
  assert.ok(lend(life,stages[1].hands));assert.equal(home.stage(life),0);const r=life.dawn();assert.equal(home.stage(life),1);assert.equal(g.state.flags['home:stage'],1);assert.ok(r[0].text.startsWith('The yard stands'));
  assert.equal(s.hands,0);assert.ok(life.name.of('potters')>0);
});
test('nothing is built on ground that is not his, nor without the money',()=>{
  const g=start(),{life}=g;life.give({obols:500});assert.equal(begin(life),false);own(g);life.purse.pay(495);assert.equal(begin(life),false);assert.equal(life.mine('home').building,false);
});
test('what he brings himself he does not pay for',()=>{
  const g=start(),{life}=g;own(g);life.give({obols:200});life.stash.add('lime',3,{force:true});life.stash.add('stone',2,{force:true});
  assert.deepEqual(missing(life,1),{});assert.ok(begin(life));assert.equal(life.purse.obols,200-stages[1].obols);assert.equal(life.stash.count('lime'),0);
});
test('the sums: every stage, each choice, and the ground',t=>{
  const sums=[];for(let n=1;n<=LAST;n++)sums.push(n===4?Object.keys(stages[4].choices).map(c=>cost(4,c)):cost(n));
  t.diagnostic('obols by stage '+JSON.stringify(sums)+', ground '+PARTS*PART.parts+' or '+PARTS*PART.work);
  const whole=sums.reduce((a,b)=>a+(Array.isArray(b)?Math.max(...b):b),0);assert.ok(whole>900&&whole<1100,'whole '+whole);
  assert.ok(sums[0]<=24,'the first within reach of the first day');const c=sums[3];assert.ok(Math.max(...c)-Math.min(...c)<=20,'no choice is the cheap one '+c);
  for(let n=1;n<=LAST;n++)for(const ch of ['workshop','kiln','stall'])for(const id of Object.keys(need(n,ch).goods))assert.ok(goods[id],id);
});
test('an ordinary worker finishes the house within his year, and can still be poor in the first months',t=>{
  // Twenty obols a lived day beside the food, a labourer when he can, no help but from neighbours.
  const g=start(),{life}=g,s=own(g);s.parts=PARTS;life.give({obols:48});const at={};
  for(let i=0;i<120&&home.stage(life)<LAST;i++){life.purse.earn(20,'work');life.stash.add('barley',1,{force:true});
    if(!s.building)begin(life,'workshop');if(s.building&&s.hands<need(s.stage+1,'workshop').hands)lend(life,1);
    const d=life.s.debts.find(x=>x.id==='plot');if(d&&life.date.due)life.settle('plot');life.dawn();at[home.stage(life)]??=i+1}
  t.diagnostic('lived days until each stage '+JSON.stringify(at));assert.equal(home.stage(life),LAST);assert.ok(at[1]<=4&&at[2]>=6&&at[7]>=30&&at[7]<=115);
});
test('the ground is paid in ten parts, and then it is his',()=>{
  const g=start(),{life}=g;life.give({obols:400});g.state.flags['home:deed']='parts';life.give({ground:true});let paid=0;
  for(let i=0;i<70;i++){const d=life.s.debts.find(x=>x.id==='plot');if(d&&life.date.due){paid+=d.obols;assert.ok(life.settle('plot'))}life.stash.add('barley',2,{force:true});life.dawn()}
  assert.equal(paid,PARTS*PART.parts);assert.equal(g.state.flags['home:paid'],true);assert.ok(life.s.debts.every(d=>d.id!=='plot'));
});
test('a part that was not paid stays on the next one',()=>{
  const g=start(),{life}=g;g.state.flags['home:deed']='work';life.give({ground:true});for(let i=0;i<13;i++)life.dawn();
  const d=life.s.debts.find(x=>x.id==='plot');assert.ok(d.obols>=PART.work*2);assert.equal(life.s.debts.filter(x=>x.id==='plot').length,1);
});
test('four people at most, each with a reason, and they eat',()=>{
  const g=start(),{life}=g,s=own(g);s.stage=5;const before=life.mouths;for(const p of household){assert.ok(p.why&&p.corner&&p.says.length>=4);life.give({lives:p.id})}
  assert.equal(s.people.length,4);assert.equal(life.mouths,before+4);assert.ok(life.meets({lives:'mikon',home:5,deed:true}));life.give({lives:'mikon'});assert.equal(s.people.length,4);
});
test('things have a place, a price or a giver, and are never lost',()=>{
  assert.ok(things.length>=12&&things.length<=20);assert.equal(new Set(things.map(t=>t.id)).size,things.length);
  const g=start(),{life}=g,s=own(g);s.stage=2;life.give({thing:'lamp'});assert.ok(home.has(life,'lamp'));assert.equal(home.put(life,'lamp'),false);for(let i=0;i<10;i++)life.dawn();assert.ok(home.has(life,'lamp'));assert.equal(home.stage(life),2);
});
test('a spoilt save becomes a whole one',()=>{
  assert.deepEqual(clean({}).things,[]);const s=clean({stage:99,choice:'palace',things:['lamp','lamp','gold'],people:['mikon','zeus'],hands:-4,today:{walked:NaN,works:[1,['brick',.5]]}});
  assert.equal(s.stage,0);assert.equal(s.choice,'');assert.deepEqual(s.things,['lamp']);assert.deepEqual(s.people,['mikon']);assert.deepEqual(s.today.works,[['brick',.5]]);assert.deepEqual(clean(JSON.parse(JSON.stringify(fresh()))),fresh());assert.equal(cleanDay(null).walked,0);
});
test('sleep: the page, the choice of work, the dawn, the morning',()=>{
  const g=start(),{life,host}=g,s=own(g);s.stage=2;s.building=true;host.setHour(21);life.update(.1);const from=life.s.slot;
  rest(life,'home');const page=night.open;assert.ok(page&&life.busy);assert.equal(life.s.slot,from,'nothing has happened yet');
  const press=(p,t)=>{const b=p.inner.find(k=>k.tag==='button'&&k.text.startsWith(t));assert.ok(b,t);b.click()};
  press(page,'Build at home');assert.equal(life.s.job,'build');press(page,'Sleep');life.update(.1);
  assert.equal(life.s.slot,from+1);assert.ok(s.hands>=2,'two days on the wall');assert.equal(life.s.slept,'home');assert.ok(page.inner.text.includes(String(date(from+1).day)));
  press(page,'Get up');assert.equal(life.busy,false);assert.equal(night.open,null);life.update(.1);assert.equal(life.s.slot,from+1);
});
test('without a roof: kiln, inn or stoa, after dark only',()=>{
  const g=start(),{life,host}=g,at=()=>g.offers().map(o=>o.id);
  // Myrto's kiln is cold until he has carried the wood for it: before that the neighbour's is the warm one.
  g.go(-633.9,-823.6);host.setHour(12);assert.ok(!at().includes('sleep:kiln'));host.setHour(21);assert.ok(at().includes('sleep:kiln'));g.go(-643.3,-820.2);assert.ok(!at().includes('sleep:kiln'));g.go(-363,-482);assert.ok(at().includes('sleep:stoa'));g.go(-585.4,-676.2);assert.ok(at().includes('sleep:inn'));
  assert.equal(rest(life,'inn'),false,'the inn wants two obols');
});
test('every day can be told in three plain sentences',()=>{
  const g=start(),{life}=g;own(g);for(let i=0;i<72;i++){life.s.slot=slot('Hekatombaion')+i;for(const w of ['home','kiln','neighbour','inn','stoa']){const t=told(life,w);assert.equal(t.length,3);for(const x of t)assert.ok(x.length<130&&/[.]$/.test(x)&&!/[!—]|undefined|NaN/.test(x),x)}const a=ahead(life);assert.ok(!/undefined|NaN/.test(a),a)}
  assert.equal(feast(slot('Pyanopsion',6))[3],'the Thesmophoria');for(const [m] of feasts)assert.ok(months.some(x=>x.name===m),m);
});
test('cooked food feeds more than raw',()=>{
  const g=start(),{life}=g;own(g);assert.equal(cook(life,'cake'),false);life.stash.add('barley',1);life.stash.add('olives',1);assert.ok(cook(life,'cake'));assert.ok(life.s.bites>=5);assert.equal(life.stash.count('barley'),0);
});
test('all works can be done well, badly and given up',async()=>{
  for(const [name,play] of Object.entries({
    brick:w=>{w.y=-1;w.a=0;w.hit('act');w.let('act')},tiles:w=>{w.hit('down');w.update(.02);w.let('down');w.pos=w.goal;w.hit('act');w.let('act')},
    well:w=>{w.t+=.6;w.rest=0;const n=w.hand==='left'?'right':'left';w.hit(n);w.let(n)},ridge:w=>{const n=w.l<=w.r?'left':'right';w.slip=9;w.hit(n);w.let(n)}})){
    const {life}=start();let got='none';await life.work(name,{},s=>{got=s});const w=life.job;assert.ok(w?.finish,name);for(let i=0;i<60&&!w.done;i++)play(w);assert.ok(w.done,name+' ends');for(let i=0;i<80&&life.job;i++)life.update(.05);
    assert.ok(got>.85&&got<=1,name+' '+got);assert.equal(life.busy,false);
    await life.work(name,{},s=>{got=s});life.job.hit('left');life.input({code:'Escape',preventDefault(){}});assert.equal(got,null);assert.equal(life.busy,false);
  }
});
test('the four tasks hold together and speak plainly',()=>{
  assert.deepEqual(clashes(),[]);assert.deepEqual(faults(pack.quests.map(q=>({...q})),pack.scenes),[]);
  for(const a of pack.asks){assert.ok(pack.scenes[a.scene]);assert.ok(pack.quests.some(q=>q.id===a.side))}
  for(const [id,q] of Object.entries(pack.scenes))for(const w of q.who)assert.ok(w==='lykos'||all.people[w]||['myrto','mikon'].includes(w),id+' '+w);
  for(const q of pack.quests){assert.ok(pack.evidence[q.id].known.every(k=>k.length===3));for(const s of [q,...q.steps])if(s.lesson)assert.ok(pack.lessons[s.lesson],s.lesson)}
  for(const l of Object.values(pack.lessons))assert.ok(l.source&&['attested','inferred','disputed'].includes(l.sure));
  const text=JSON.stringify([pack.scenes,pack.quests,household,stages,things]);assert.ok(!/—|–(?!\d)/.test(text),'no dashes');assert.ok(!/[a-z]!/.test(text),'nobody shouts');
});
test('from the ruin to the hearth, played',()=>{
  const g=start(),{life,quests:Q,state}=g;life.give({obols:900,goods:{}});life.stash.add('barley',40,{force:true});
  Q.start('h-ruin');g.go(...pack.spots.gate);Q.tick({x:pack.spots.gate[0],z:pack.spots.gate[1],hour:9});state.flags['home:deed']='parts';Q.did('talk','home-terms');assert.equal(life.s.debts[0].id,'plot');
  state.flags['home:claim']='bench';Q.did('talk','home-doubt');assert.equal(Q.step('h-ruin').id,'mate');Q.did('talk','home-mate');Q.did('talk','home-sworn');assert.ok(life.s.lessons.includes('h-bench'));
  const tick=()=>Q.tick({x:0,z:0,hour:9});begin(life);tick();lend(life,9);life.dawn();tick();assert.ok(Q.done('h-ruin'));
  Q.start('h-door');Q.did('talk','home-fig');begin(life);tick();Q.did('work','brick',.8);assert.ok(life.mine('home').hands>=2);lend(life,9);life.dawn();tick();state.flags['home:hegeso']='sold';Q.did('talk','home-hang');const n=life.purse.obols;tick();assert.equal(life.purse.obols,n-62);assert.ok(Q.done('h-door'));
  Q.start('h-hearth');life.stash.add('figs',1);tick();Q.did('talk','home-hearth');assert.ok(Q.done('h-hearth'));assert.ok(home.lives(life,'mikon'));
});
test('the plot frame goes there and back, and the gate is on the street',()=>{
  const [x,z]=homeAt(3,-5),[u,v]=inHome(x,z);assert.ok(Math.abs(u-3)<1e-9&&Math.abs(v+5)<1e-9);assert.ok(onPlot(x,z)&&!onPlot(...homeAt(0,3)));
});
test('at every stage he can walk from the street to the hearth, the bed, the chest and every guest',async()=>{
  const {homeSolids}=await import('../src/world/home-plot.js'),R=.28,step=.1,bad=[];
  for(let stage=0;stage<=LAST;stage++)for(const choice of stage<4?['workshop']:['workshop','kiln','stall']){
    const solid=homeSolids().filter(b=>stage>=b.from&&stage<=(b.to??99)&&(!b.only||b.only.includes(choice)));
    const free=(x,z)=>!solid.some(b=>{if(b.r)return Math.hypot(x-b.x,z-b.z)<b.r+R;const a=b.turn??0,c=Math.cos(a),s=Math.sin(a),u=(x-b.x)*c-(z-b.z)*s,v=(x-b.x)*s+(z-b.z)*c;return Math.hypot(Math.max(0,Math.abs(u)-b.w),Math.max(0,Math.abs(v)-b.d))<R});
    const key=(i,j)=>i+','+j,seen=new Set([key(0,10)]),todo=[[0,10]];while(todo.length){const [i,j]=todo.pop();for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]]){const n=[i+a,j+b],k=key(...n);if(seen.has(k)||Math.abs(n[0])>90||n[1]>15||n[1]<-130||!free(n[0]*step,n[1]*step))continue;seen.add(k);todo.push(n)}}
    const reach=(p,r)=>{for(const k of seen){const [i,j]=k.split(',');if(Math.hypot(i*step-p[0],j*step-p[1])<=r)return true}return false};
    const S=pack.spots,at=p=>inHome(...p),want=[['court',at(S.court),.4]];
    if(stage>=1)want.push(['hearth',stage>1?[5.1,-6.4]:[4.2,-6.4],.9],['bed',stage>1?[6.4,-7.35]:[6.2,-7],.9],['chest',stage>1?[5.2,-7.5]:[6.2,-5.6],.9],['wakes',[1.7,-4.6],.15],['fig',at(S.fig),1.5]);
    if(stage>=2)want.push(['porch',at(S.porch),.5]);if(stage>=5)want.push(['second room',[6,-10],.6]);if(stage>=7)want.push(['men’s room',[5.2,-2.9],.6],['andron',at(S.andron),.4]);
    for(const [n,p,r] of want)if(!reach(p,r))bad.push(stage+' '+choice+' '+n);
  }
  assert.deepEqual(bad,[]);
});

test('the open leaf of every door has a body where it is drawn, for his feet and for the lens',async()=>{
  const {homeSolids}=await import('../src/world/home-plot.js'),{plankLeaf}=await import('../src/world/home-yard.js'),{MeshBuilder}=await import('../src/arch/geom.js');
  const leaves=homeSolids().filter(b=>b.id==='leaf');assert.ok(leaves.length>=4&&leaves.every(b=>b.eye));
  // One door in the middle of a wall that runs askew: the planks lie inside the body, and fill it.
  const {leafAt}=await import('../src/world/home-yard.js'),w={at:[1,2,4,6]},s=2.2,wide=1.16,m=new MeshBuilder(),L=5,a=.6,b=.8,{along,back,half,turn}=leafAt(s,wide);
  plankLeaf({joinery:m},w,s,wide,'blue');const p=m.geometry().attributes.position,T=Math.atan2(-b,a)+turn,x=1+a*along-b*back,z=2+b*along+a*back;let u0=9,u1=-9,v1=0;
  for(let i=0;i<p.count;i++){const dx=p.getX(i)-x,dz=p.getZ(i)-z,u=dx*Math.cos(T)-dz*Math.sin(T),v=dx*Math.sin(T)+dz*Math.cos(T);u0=Math.min(u0,u);u1=Math.max(u1,u);v1=Math.max(v1,Math.abs(v))}
  assert.ok(Math.abs(u0+half)<.02&&Math.abs(u1-half)<.02&&v1<.08,[u0,u1,v1,half].join());
});
test('the animals of the yard are kinds that the city has',async()=>{
  const {yardBeasts}=await import('../src/world/home-plot.js'),{kinds}=await import('../src/living/beasts.js');
  for(const [kind] of yardBeasts)assert.ok(kinds[kind],kind);
});
