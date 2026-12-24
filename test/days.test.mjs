// The year: every feast can be kept, something small happens every day, nothing
// twice in a season, and whoever has no money can take part all the same.
import test from 'node:test';
import assert from 'node:assert/strict';
import {festivals,deck,places,days,draw,possible,feasts,besieged,standing,ways,answer,page,where} from '../src/life/days/index.js';
import {plugins,works} from '../src/life/plugins.js';
import {goods} from '../src/life/goods.js';
import {months,slot,season} from '../src/life/calendar.js';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {heightAt} from '../src/world/athens_heightfield.js';
import {everyday,ranks} from '../src/life/name.js';
import {clean} from '../src/life/state.js';
import {lifeHost} from './support/life-host.mjs';
globalThis.document??={activeElement:null};
const gives=new Set(['obols','name','skill','fed']),circles=['potters','harbour','market','stone','land','hill','gods'],skills=['clay','stone','sea','land','trade','word','body'];
test('the feasts and the deck are well made',()=>{
  assert.ok(deck.length>=40,deck.length+'');assert.ok(festivals.length>=12);assert.equal(new Set([...deck,...festivals].map(x=>x.id)).size,deck.length+festivals.length);
  for(const x of [...festivals,...deck]){
    assert.ok(x.at.every(Number.isFinite)&&x.hours[0]<x.hours[1],x.id);if(x.on){assert.ok(months.some(m=>m.name===x.on[0])&&[1,6,12,18,24,30].includes(x.on[1])&&x.eve&&x.source,x.id)}
    if(x.ask)assert.ok(x.ask.length<=3&&x.ask.some(a=>!a.want),x.id+' has a way for somebody with empty hands');
    for(const a of [...(x.ask??[]),...(x.work?[x.work]:[])]){for(const k of Object.keys(a.give??{}))assert.ok(gives.has(k),x.id+' '+k);for(const c of Object.keys(a.give?.name??{}))assert.ok(circles.includes(c),c);for(const c of Object.keys(a.give?.skill??{}))assert.ok(skills.includes(c),c);if(a.cost)assert.ok(goods[a.cost]&&a.want?.any?.[a.cost],x.id);if(a.name)assert.ok(works[a.name],a.name)}
    for(const t of [x.text].flat().concat(x.eve??[],x.lost??[],x.name??[],x.work?.good??[],x.work?.poor??[],(x.ask??[]).flatMap(a=>[a.text,a.say]))){assert.doesNotMatch(t,/[—–]|'|undefined/,t);assert.ok(t.length<=430,x.id+' '+t.length)}
  }
});
test('two and a half years: always something, never the same in a season',t=>{
  const seen={},last={},used=new Set();let n=0;
  for(let s=slot('Metageitnion',12);s<slot('Mounichion',1,3);s++){assert.ok(possible(s,seen).length>=2,'the deck runs dry at '+s);
    for(const c of draw(s,seen)){n++;used.add(c.id);if(last[c.id]!==undefined)assert.ok(s-last[c.id]>=12,c.id+' comes back after '+(s-last[c.id]));last[c.id]=s;if(c.siege!==undefined)assert.equal(c.siege,besieged(s));if(c.in)assert.ok(c.in.includes(season(s)))}}
  t.diagnostic(n+' happenings, '+used.size+' of '+deck.length+' different');assert.ok(used.size>=deck.length-1);
});
test('a whole year is lived: every feast kept, the morning says so, the save survives it',t=>{
  const g=lifeHost({plugins:[...plugins],works}),{life}=g;life.begin();life.give({obols:40});life.s.slot=slot('Skirophorion',30,1);g.host.settings={pressure:'off'};const kept=new Set(),told=new Set();let pages=0;
  for(let i=0;i<72;i++){const report=life.dawn({quiet:true});for(const r of report)if(r.kind==='feast')told.add(r.text);life.give({obols:6});
    for(const x of standing(life)){const n=g.said.length;life.t+=30;g.host.setHour((x.hours[0]+x.hours[1])/2);g.go(...x.at);
      if(!x.ask&&!x.work&&!x.place){life.notice({...g.host.pos,hour:g.host.hour()});if(standing(life).includes(x))assert.fail(x.id+' was not said');assert.ok(g.said.length>n);continue}
      assert.ok(g.offers().some(o=>o.id==='days:'+x.id),x.id+' is offered');const way=ways(life,x).filter(a=>!a.want||life.meets(a.want));const pick=way[i%way.length]??{say:x.work.good,give:x.work.give};
      if(i%5===0&&way.length){page(life,x);assert.ok(life.busy);pages++;life.close()}
      assert.ok(answer(life,x,pick)?.length>10,x.id);assert.equal(answer(life,x,pick),null,'only once');assert.ok(!g.offers().some(o=>o.id==='days:'+x.id));if(x.on)kept.add(x.id)}
    if(i===30){const raw=JSON.parse(JSON.stringify(life.mine('days')));assert.deepEqual(days.clean(raw),raw)}}
  assert.deepEqual([...kept].sort(),festivals.map(f=>f.id).sort());assert.ok(told.size>=festivals.length);assert.ok(life.name.sum>70&&life.name.sum<=112,'a year of every feast and every happening: '+life.name.sum);t.diagnostic(pages+' pages opened; good name '+Math.round(life.name.sum)+' from a year of days alone');
  assert.deepEqual(days.clean({seen:{nothing:3,cow:'x'},cards:['nothing'],day:'a'}),{seen:{},kept:{},day:-1,cards:[],done:[]});
});
test('in the siege the feasts of the open country are not kept',()=>{const s=slot('Poseideon',24,1);assert.ok(besieged(s));assert.equal(feasts(s).length,0);assert.equal(feasts(slot('Poseideon',24,0)).length,1)});
test('every place can be stood at',async()=>{
  const {world}=await prepareWorld(),bad=[];for(const x of [...festivals,...deck]){let ok=false;for(let i=0;i<30&&!ok;i++){const a=i*2.39996,r=2.6*i/30,X=x.at[0]+Math.cos(a)*r,Z=x.at[1]+Math.sin(a)*r,y=heightAt(X,Z);ok=y>.12&&!world.resolveCapsule(X,Z,y,.35,1.75,null).hitCount}if(!ok)bad.push(x.id)}assert.deepEqual(bad,[]);assert.ok(Object.keys(places).length>=8);
});
test('the two contests can be won, lost and left',async t=>{
  const run=async(name,hand)=>{const g=lifeHost({plugins:[],works});let score;const C=await works[name](),w=new C(g.life,{},s=>{score=s});w.begin();let n=0;for(;score===undefined&&n<9000;n++){hand(w,n/60);w.update(1/60)}w.gone();assert.equal(w.down.size,0);return {score,sec:n/60}},hold=(w,n,on)=>on?w.hit(n):w.let(n);
  const a=await run('d-torch',w=>{hold(w,'act',w.f>.34||w.f>.2&&w.down.has('act'));const u=w.gust();hold(w,'left',u<0);hold(w,'right',u>0)});const b=await run('d-torch',w=>hold(w,'act',true)),c=await run('d-torch',()=>{});
  const d=await run('d-boat',w=>{if(w.turning)return hold(w,'left',true);hold(w,'left',false);const near=(w.u<.5?w.u:1-w.u)*w.beat<.05;hold(w,'act',near)}),e=await run('d-boat',()=>{}),f=await run('d-boat',(w,s)=>hold(w,'act',Math.floor(s*6)%2===0));
  t.diagnostic('torch: careful '+a.score?.toFixed(2)+' in '+a.sec.toFixed(0)+' s, always running '+b.score?.toFixed(2)+', walking '+c.score?.toFixed(2));t.diagnostic('boat: careful '+d.score?.toFixed(2)+' in '+d.sec.toFixed(0)+' s, asleep '+e.score?.toFixed(2)+', hammered '+f.score?.toFixed(2));
  assert.ok(a.score>=.75);assert.ok(b.score<.6);assert.ok(c.score<.6);assert.ok(d.score>=.85);assert.ok(e.score<.2);assert.ok(f.score<.7);assert.ok(a.sec<60&&d.sec<60);
});

test('an ordinary year makes a neighbour, not the first man of the street',t=>{
  // How many good things he does in the six days between two evenings: works, buys, gives, talks, keeps the day.
  const year=(busy,deeds)=>{const g=lifeHost({plugins:[],works:{}}),{life}=g;life.begin();life.s.slot=72;const c=['potters','market','harbour','gods','land'],k=['trade','market','job','feast','happening','talk','gift'];let n=0;
    for(let s=0;s<72;s++){life.s.slot=72+s;for(let i=0;i<busy;i++,n++)life.name.add(c[n%c.length],[1.5,.6,1.5,4,3,.6,1.2][n%7],'',k[n%7]);if(deeds&&s%6===0)life.name.add(circles[(s/6)%7],10,'He decided something.')}return Math.round(life.name.sum)};
  const quiet=year(1),plain=year(3),all=year(7),deeds=year(3,true);t.diagnostic(`one thing a day ${quiet}, three ${plain}, everything ${all}, three and twelve decisions ${deeds}`);
  assert.ok(plain>=90&&plain<=110&&all<=112&&quiet>=40&&quiet<90);assert.ok(ranks.findLastIndex(r=>plain>=r.at)===2,'a neighbour');assert.ok(deeds>=plain+60,'what he decides carries the rest');
  for(const [k,v] of Object.entries(everyday.worth))assert.ok(v>0&&v<=1,k);
  const old=clean({v:1,open:true,slot:80,ordinary:{year:1,sum:44.5}});assert.deepEqual(old.ordinary,{year:1,sum:44.5});assert.deepEqual(clean({v:1,ordinary:'x'}).ordinary,{year:0,sum:0});
});

test('after the last scene the days go on, and some of them know what happened',()=>{
  const g=lifeHost({plugins:[...plugins],works}),{life}=g;life.begin();life.give({obols:60});life.s.slot=slot('Mounichion',24,1);const met=new Set(),mine=deck.filter(c=>c.want?.done==='w-meet');assert.ok(mine.length>=12);
  assert.ok(!standing(life).some(x=>mine.includes(x)),'not before');const done=g.host.quests.done;g.host.quests.done=id=>id==='w-meet'||done.call(g.host.quests,id);
  for(let i=0;i<150;i++){const r=life.dawn({quiet:true});assert.ok(Array.isArray(r));life.give({obols:4});const all=standing(life);assert.ok(all.length,'an empty day at '+life.s.slot);for(const x of all)if(mine.includes(x))met.add(x.id)}
  assert.deepEqual([...met].sort(),mine.map(c=>c.id).sort(),'each of them comes, and in its own weeks');
});
test('the feasts that one can walk into stand on free ground, and are small',async()=>{
  const {stages,run,altar,dress}=await import('../src/life/days/stage.js'),{world}=await prepareWorld(),bad=[],hit=(x,z,r=.28)=>world.resolveCapsule(x,z,heightAt(x,z),r,1.75,null).hitCount>0;
  assert.deepEqual(where.map(w=>w.id),Object.keys(stages));for(const w of where)assert.ok(festivals.some(f=>f.on.join()===w.on.join()),w.id+' has its page');
  for(const [id,s] of Object.entries(stages)){const list=s.plan();assert.ok(list.length<=30,id+' '+list.length);for(const [i,a] of list.entries())if(a.way===undefined&&hit(a.x,a.z))bad.push(id+' '+i+' '+a.x.toFixed(1)+','+a.z.toFixed(1));
    if(s.path)for(let i=0;i<s.path.length-(id==='race'?1:0);i++){const p=s.path[i],q=s.path[(i+1)%s.path.length];for(let u=0;u<1;u+=.1){const x=p[0]+(q[0]-p[0])*u,z=p[1]+(q[1]-p[1])*u;if(hit(x,z))bad.push(id+' way '+i+' '+x.toFixed(1)+','+z.toFixed(1))}}}
  assert.deepEqual(bad,[]);const m=dress();assert.ok(m.geometry.attributes.position.count<60000);
});

test('one feast gives way to the next, also when no day lies between them',async()=>{
  const g=lifeHost({plugins:[...plugins],works}),{life}=g,days=plugins.find(p=>p.id==='days'),wait=()=>new Promise(r=>setTimeout(r,60));life.begin();g.host.engine={};
  const stand=async(w,year)=>{life.s.slot=slot(...w.on,year);for(let i=0;i<3;i++){days._stage({x:w.at[0],z:w.at[1],hour:18<w.hours[1]?Math.max(18,w.hours[0]):w.hours[1]-1},life);await wait()}return days.stage?.id};
  for(const id of ['ring','race','jugs','race'])assert.equal(await stand(where.find(w=>w.id===id),2),id);
  life.s.slot=slot('Thargelion',6,2);days._stage({x:0,z:0,hour:12},life);assert.equal(days.stage,null);
});
