// Herms as places he can go back to: finding, saving, going, and when not.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {herms} from '../src/data/herms.js';
import {lifeHost} from './support/life-host.mjs';
import {on,off} from '../src/game/bus.js';
const el=()=>({className:'',hidden:false,textContent:'',offsetWidth:0,kids:[],classList:{s:new Set(),add(...a){a.forEach(x=>this.s.add(x))},remove(...a){a.forEach(x=>this.s.delete(x))},contains(x){return this.s.has(x)}},setAttribute(){},append(...k){this.kids.push(...k)},appendChild(k){this.kids.push(k);return k},replaceChildren(...k){this.kids=k},get text(){return this.kids.map(k=>typeof k==='string'?k:k.text).join('|')}});
globalThis.document??={createElement:el,querySelector:()=>({}),head:el()};
const real=globalThis.fetch;globalThis.fetch=async u=>new Response(readFileSync(new URL('..'+u,import.meta.url)));
const {loadAthensTerrain,heightAt,SEA_LEVEL}=await import('../src/world/athens_heightfield.js');await loadAthensTerrain();globalThis.fetch=real;
const {fresh,clean,greet,begin,greeted,box,KEY,called,due}=await import('../src/life/herms/found.js');
const {planNow,words,why,late,light,lasts,hoursFor,stand,Trip,LEAST,MOST,LIFT}=await import('../src/life/herms/going.js');
const {PACE,wayNow,Along,long}=await import('../src/life/herms/ways.js');
const {Herms}=await import('../src/life/herms/core.js');
const {plugin}=await import('../src/life/herms/index.js');
const {closed}=await import('../src/life/gates/index.js');
const {cityside}=await import('../src/city/gate-leaves.js');
const by=id=>herms.find(h=>h.id===id),at=id=>[by(id).x,by(id).z],near=(a,b,d,why)=>assert.ok(Math.abs(a-b)<=d,(why??'')+' '+a+' is not '+b);
const all=()=>{const o=fresh();for(const h of herms)greet(o,h.id,1);return o};

// A page that is not there, with a clock and a walker.
function page({at:[x,z]=at('dipylon'),hour=9,game=null,motion='on'}={}){
  let h=hour;const hours=[],xp={root:el(),settings:{motion,view:'third'},game,walker:{worldPos:{x,z},_groundYAt:()=>0,callHero:null,hero:null,enterAt(a,b,yaw){this.worldPos.x=a;this.worldPos.z=b;this.yaw=yaw;xp.jumps++}},jumps:0,asides:[],toasts:[],toast:t=>xp.toasts.push(t),
    map:{isOpen:true,sheet:el(),_show(){},setOpen(v){if(!v&&xp.herms.trip)return;this.isOpen=v}},engine:{lateShaders:{stats:{waiting:0}},streams:{pending:0}},collision:null,
    getHour:()=>h,setTime(v){h=((v%24)+24)%24;hours.push(h);game?.life?.update?.(0)},hours,_ownLens:()=>({eye:[0,0,0],d:{x:0,y:0,z:-1},fov:55}),_place(){}};
  xp.herms=new Herms(xp);return xp;
}
const story=(o={})=>({on:true,holds:new Set(),life:{busy:false,byId:new Map(),s:{slot:3},open:true,pressure:'full',host:{},mine:()=>fresh(),notice(){}},quests:{done:()=>true,step:()=>null,active:()=>[]},hero:null,...o});
const walk=(xp,sec,each=()=>{})=>{for(let t=0;t<sec;t+=1/30){xp.herms.update(1/30);each(t)}};

test('the table keeps what the contract asks of it',()=>{
  const ids=new Set();for(const h of herms){
    assert.match(h.id,/^[a-z0-9-]+$/);assert.ok(!ids.has(h.id));ids.add(h.id);
    for(const k of ['x','z','yaw'])assert.ok(Number.isFinite(h[k]),h.id+' '+k);
    assert.ok(h.saying.split(/\s+/).length<=12,h.id+' saying');assert.ok(h.note.split(/\s+/).length<=40,h.id+' note');
    assert.ok(['attested','inferred','game choice'].includes(h.mark));assert.ok(['here','already'].includes(h.stands));assert.ok(h.source&&h.name&&h.greek);
    assert.ok(heightAt(h.x,h.z)>SEA_LEVEL,h.id+' stands in the sea');
  }
  for(const id of ['dipylon','the-herms','lyceum','zea'])assert.ok(ids.has(id),id);
});

test('he finds one by greeting it, once, and reads it afterwards',()=>{
  const xp=page(),H=xp.herms,here=()=>{const out=[];H.offers((p,r,make)=>{if(Math.hypot(p[0]-xp.walker.worldPos.x,p[1]-xp.walker.worldPos.z)<=r)out.push(make())});return out};
  const o=by('dipylon');xp.walker.worldPos.x=o.x+Math.sin(o.yaw)*1.5;xp.walker.worldPos.z=o.z+Math.cos(o.yaw)*1.5;
  const a=here();assert.equal(a.length,1);assert.equal(a[0].text+' '+a[0].name,'Greet Hermes');assert.equal(H.signs().length,0);
  a[0].act();assert.match(H.card.text,/Now on your map/);assert.ok(H.card.text.includes(o.saying));assert.ok(!H.card.hidden);
  assert.deepEqual(H.signs().map(s=>s.id),['herm-dipylon']);
  const b=here();assert.equal(b[0].text+' '+b[0].name,'Read the herm');b[0].act();assert.ok(H.card.text.includes(o.note)&&H.card.text.includes(o.source));
  xp.walker.worldPos.x+=30;walk(xp,.2);assert.ok(H.card.hidden,'the card goes when he does');assert.equal(here().length,0);
});

test('saves: what is odd is dropped, unknown ids are kept, old saves know those three',()=>{
  const o=clean({v:1,met:{dipylon:4,later:2,bad:'x'},day:[],told:['zea',7],gift:{slot:'a'},left:-3});
  assert.deepEqual(o.met,{dipylon:4,later:2});assert.deepEqual(o.told,['zea']);assert.equal(o.gift,null);assert.equal(o.left,0);
  assert.deepEqual(clean(JSON.parse(JSON.stringify(o))),o);assert.deepEqual(clean(null),fresh());
  const old=fresh();begin(old,{been:()=>true,slot:5});assert.deepEqual(Object.keys(old.met).sort(),['dipylon','the-herms','zea']);
  assert.equal(begin(old,{been:()=>true}),false);
  const young=lifeHost({plugins:[plugin]});assert.equal(greeted(young.life.mine('herms')).length,0,'a new story knows none');
  const L=lifeHost({plugins:[plugin]});L.life.s.plug={};L.host.quests.done=id=>id==='ashore';L.state.act=3;L.life.start();
  assert.deepEqual(Object.keys(L.life.mine('herms').met).sort(),['dipylon','the-herms','zea']);
  const M=lifeHost({plugins:[plugin]});M.life.asIf(3);assert.equal(greeted(M.life.mine('herms')).length,3);
});

test('free roam: its own small box, and no word about gates',()=>{
  const m=new Map(),store={getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};
  const a=box(store);greet(a.own,'the-herms');a.save();assert.ok(m.has(KEY));assert.ok(box(store).own.met['the-herms']!==undefined);
  m.set(KEY,'{broken');assert.deepEqual(box(store).own,fresh());
  const xp=page({hour:23});xp.herms.free={own:all(),save(){}};assert.equal(xp.herms.why(by('lyceum')),null);
  assert.ok(xp.herms.go(by('lyceum')));assert.equal(xp.herms.trip.p.bar,null);
});

test('the way: along streets, over no wall, and as long as it takes to walk',()=>{
  const p=planNow({from:at('dipylon'),hour:9,h:by('the-herms'),own:all()}),straight=Math.hypot(at('dipylon')[0]-at('the-herms')[0],at('dipylon')[1]-at('the-herms')[1]);
  assert.ok(p.length>=straight&&p.length<straight*1.6,p.length+' for '+straight);near(p.hours,p.length/PACE/3600,1e-9);near(p.till,9+p.hours,1e-9);
  const q=planNow({from:at('the-herms'),hour:9,h:by('lyceum'),own:all()});assert.equal(new Along(q.pts).crossings().length,1,'through one gate');
  assert.equal(wayNow([0,0],[2,1]).length,2,'two steps are a way too');
  const z=wayNow(at('zea'),at('the-herms'));assert.ok(long(z)>7500&&long(z)<9500);
  assert.match(words(p)[0],/minutes on foot; you will be there early in the morning\.$|minutes on foot; you will be there by mid-morning\.$/);
});

test('from the Dipylon there is a way to every herm, and a name for it that can be said',()=>{
  for(const h of herms){if(h.id==='dipylon')continue;const p=wayNow(at('dipylon'),at(h.id)),d=Math.hypot(h.x-at('dipylon')[0],h.z-at('dipylon')[1]);
    if(d>120)assert.ok(p.length>2,h.id+': no way found');assert.ok(long(p)<Math.max(d*1.9,d+250),h.id+' '+long(p)+' for '+d);assert.ok(new Along(p).crossings().length<=3,h.id+' crosses the wall '+new Along(p).crossings().length+' times')}
  assert.equal(called(by('academy-half')),'the herm halfway to the Academy');assert.equal(called(by('dipylon')),'the herm at the Dipylon');
});

test('the clock goes on by just that much, in small steps, through dusk',()=>{
  const xp=page({at:at('the-herms'),hour:18.3});xp.herms.free={own:all(),save(){}};
  assert.ok(xp.herms.go(by('lyceum')));const p=xp.herms.trip.p;walk(xp,MOST+2);
  near(xp.getHour(),18.3+p.hours,1e-6);const steps=xp.hours.map((v,i)=>v-(i?xp.hours[i-1]:18.3));assert.ok(steps.every(s=>s>0&&s<=.125));assert.ok(steps.length>=5);
  const over=page({at:at('the-herms'),hour:23.8});over.herms.free={own:all(),save(){}};over.herms.go(by('zea'));walk(over,MOST+2);assert.ok(over.getHour()<2);
});

test('the sheet stays until the place is ready, not less than a second and a half, not more than some six',()=>{
  const xp=page({at:at('dipylon')});xp.herms.free={own:all(),save(){}};xp.herms.go(by('the-herms'));let t=0;while(xp.map.isOpen&&t<20){xp.herms.update(1/30);t+=1/30}
  assert.ok(t>=LEAST&&t<=MOST+LIFT+.3,'open for '+t);assert.equal(xp.jumps,1);
  const w=xp.walker.worldPos,o=by('the-herms');near(Math.hypot(w.x-o.x,w.z-o.z),1.5,.6);
  const slow=page({at:at('dipylon')});slow.herms.free={own:all(),save(){}};slow.engine.lateShaders.stats.waiting=9;slow.herms.go(by('the-herms'));t=0;while(slow.map.isOpen&&t<20){slow.herms.update(1/30);t+=1/30}
  near(t,MOST+LIFT,.2);assert.equal(slow.herms.last.ready,false);
  assert.equal(slow.herms.trip,null);assert.ok(!slow.map.sheet.classList.contains('going'));
});

test('shut gates: as far as the herm of the gate on his side, then',()=>{
  const shut=h=>h<5.4||h>=18.8,own=all();
  const p=planNow({from:at('lyceum'),hour:20,h:by('the-herms'),own,shut});
  assert.ok(p.bar&&p.bar.now);assert.equal(cityside(p.pts.at(-1)[0],p.pts.at(-1)[1]),cityside(...at('lyceum')),'he stays outside');
  assert.match(words(p)[0],/^The gates are shut\. As far as .*, then\./);assert.equal(new Along(p.pts).crossings().length,0);
  // From within, out by the Dipylon: the herm there is on his side.
  const q=planNow({from:at('the-herms'),hour:20,h:{...by('dipylon'),id:'out',name:'the tombs',x:-740,z:-850},own,shut});
  assert.equal(q.to.id,'dipylon');assert.match(words(q)[0],/As far as the Dipylon, then\./);
  // Not shut yet, but before he gets there.
  const z=planNow({from:at('zea'),hour:18.4,h:by('the-herms'),own,shut});assert.ok(z.bar&&!z.bar.now);assert.match(words(z)[0],/will be shut before you get there/);
  // By day, or within the walls, nobody stops him.
  assert.equal(planNow({from:at('lyceum'),hour:12,h:by('the-herms'),own,shut}).bar,null);assert.equal(planNow({from:at('dipylon'),hour:22,h:by('the-herms'),own,shut}).bar,null);
  assert.equal(closed({on:true,open:true,pressure:'full',s:{slot:3}},20),true);
});

test('when he cannot go, one short line says why',()=>{
  const to=at('the-herms'),say=o=>why(page({game:story(o)}),to),Q=o=>({done:()=>true,step:()=>null,active:()=>[],...o});
  assert.equal(say({}),null);
  const lines=[say({holds:new Set(['talk'])}),say({film:{}}),say({ride:{}}),say({life:{busy:true,byId:new Map()}}),say({quests:Q({done:()=>false})}),say({chase:{}}),say({trailing:{}}),say({bier:{}}),say({ember:{}}),say({rope:{}}),
    say({life:{byId:new Map([['book',{tours:{on:{}}}]])}}),say({hero:{horse:{state:'led'}}}),say({hero:{horse:{state:'stand',busy:true}}}),
    say({quests:Q({active:()=>['q'],step:q=>q==='q'?{do:'ride'}:null}),hero:{horse:{ridden:true,state:'stand'}}}),say({quests:Q({active:()=>['q'],step:q=>q==='q'?{lead:'goat'}:null}),sideLife:{led:()=>true}})];
  for(const l of lines){assert.equal(typeof l,'string');assert.ok(l.length<72&&!/!|—/.test(l),l)}assert.ok(new Set(lines).size>=10);
  assert.equal(say({hero:{horse:{state:'stand',ridden:true}}}),null,'on horseback the horse comes too');
  assert.match(why(page({at:[to[0]+2,to[1]]}),to),/in front of it/);
  const xp=page({game:story({chase:{}})});assert.equal(xp.herms.go(by('the-herms')),false);assert.equal(xp.herms.trip,null);
});

test('riding: the horse is there when he arrives, and inside the walls he leads it',async()=>{
  let brought=0;const horse={ridden:true,dismount(now){assert.ok(now);this.ridden=false;return true},state:'stand',home:null,_brought(){brought++;return true}},game=story({hero:{horse}});const own=all();game.life.mine=()=>own;game.life.byId.set('herms',plugin);
  const xp=page({at:at('the-herms'),game});
  assert.ok(xp.herms.go(by('dipylon')));assert.ok(xp.herms.trip.rides);await import('../src/game/horse.js');await new Promise(r=>setTimeout(r,20));walk(xp,MOST+1);assert.equal(brought,1);assert.equal(horse.state,'led');
  // Out on the road he stays in the saddle.
  horse.ridden=true;horse.state='ridden';brought=0;assert.ok(xp.herms.go(by('academy-half')));await new Promise(r=>setTimeout(r,20));walk(xp,MOST+1);assert.ok(horse.ridden);assert.equal(brought,0);
  assert.match(lasts(.5,true),/^About 30 minutes$/);
});

test('a task that would not wait is named before he goes',()=>{
  const q={id:'a',title:'The Assembly'},Q={active:()=>[q],step:()=>({comes:[5,9]})};
  assert.match(late(Q,8.8,.5),/^The Assembly will not wait/);assert.equal(late(Q,7,.5),'');assert.equal(late(Q,12,.5),'');assert.equal(late(null,8,1),'');
});

test('he stands before the stone and looks along the street, not into the wall',()=>{
  const o=by('the-herms'),[x,z,yaw]=stand(o,null);near(Math.hypot(x-o.x,z-o.z),1.5,.01);
  const face=[Math.sin(o.yaw),Math.cos(o.yaw)],look=[-Math.sin(yaw),-Math.cos(yaw)];near(face[0]*look[0]+face[1]*look[1],0,.01);
  // Something stands where he would: a step further.
  const c={resolveCapsule:(a,b)=>Math.hypot(a-x,b-z)<.2?{hitCount:1}:{hitCount:0}},s=stand(o,{collision:c,walker:{_groundYAt:()=>0}});assert.ok(Math.hypot(s[0]-x,s[1]-z)>.2);
});

test('a hermaion: one in a day at most, never paid for looking; what he leaves is seen',()=>{
  const {life,said}=lifeHost({plugins:[plugin]}),own=life.mine('herms');let days=0,coins=0;
  for(let slot=1;slot<=60;slot++){life.s.slot=slot;let n=0;for(const h of herms.slice(0,12)){if(plugin.touched(life,h))n++;greet(own,h.id,slot);if(plugin.touched(life,h))assert.fail('twice at one stone')}assert.ok(n<=1);days+=n;const was=life.purse.obols;if(n){if(own.gift.kind==='coin')coins++;assert.ok(plugin.take(life));assert.equal(plugin.take(life),false)}assert.ok(life.purse.obols-was<=1)}
  assert.ok(days>20&&days<=60);assert.ok(coins>2);assert.equal(life.purse.obols-0>=0,true);assert.equal(own.half,coins%2===1);
  assert.deepEqual(plugin.more(life,herms[0]),[]);life.satchel.add('figs',2);const m=plugin.more(life,herms[0]);assert.equal(m.length,1);m[0].act();assert.equal(life.satchel.count('figs'),1);assert.equal(own.left,1);assert.deepEqual(plugin.more(life,herms[0]),[],'once a day');assert.ok(said.some(t=>/foot/.test(t)));
  assert.deepEqual(clean(JSON.parse(JSON.stringify(own))),own);
});

test('ten, twenty, all: a word from the street, once each, and a small thing for the door',()=>{
  const own=fresh();herms.slice(0,9).forEach(h=>greet(own,h.id,1));assert.equal(due(own),null);greet(own,herms[9].id,1);assert.equal(due(own).id,'ten');own.said.push('ten');assert.equal(due(own),null);
  const said=[],given=[],street={quiet:true,speak:(w,l)=>said.push(l)},all_=all();
  const life={busy:false,s:{slot:4},host:{xp:{herms:{left:0}},save(){}},mine:()=>all_,byId:new Map([['people',{street}]]),give:o=>given.push(o)};
  for(let i=0;i<5;i++)plugin.notice({x:0,z:0},life);assert.equal(said.length,1);assert.deepEqual(given,[{thing:'hermlet'}]);assert.deepEqual([...all_.said].sort(),['all','ten','twenty']);
});

test('who is asked the way may name one, once a day; it then lies pale on the sheet',()=>{
  const {life}=lifeHost({plugins:[plugin]}),o=by('theatre');life.s.slot=5;assert.equal(plugin.asked(life,[o.x+20,o.z]).id,'theatre');assert.equal(plugin.asked(life,at('zea')),null);life.s.slot=6;assert.equal(plugin.asked(life,[9000,9000]),null);
  const xp=page();xp.herms.free={own:life.mine('herms'),save(){}};const s=xp.herms.signs();assert.equal(s.length,1);assert.ok(s[0].told);assert.equal(xp.herms.go(o),false,'he has not been there');
});

test('words: no numbered hours, no words of our time',()=>{
  for(let h=0;h<24;h+=.25)assert.doesNotMatch(light(h),/\d/);
  const src=['going','core','found','index'].map(f=>readFileSync(new URL('../src/life/herms/'+f+'.js',import.meta.url),'utf8')).join('\n')+readFileSync(new URL('../src/data/herms.js',import.meta.url),'utf8');
  assert.doesNotMatch(src,/fast travel|waypoint|unlock/i);assert.equal(hoursFor(8640),1);
});
