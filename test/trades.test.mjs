// The trades: every work played by a good, a middling and a clumsy hand, at
// even and at uneven frames; what it pays; and the side matters around it.
import test from 'node:test';
import assert from 'node:assert/strict';
import {places,byId,seen,called} from '../src/life/trades/places.js';
import {trades,tradeWorks,pay,isOpen,PAID} from '../src/life/trades/index.js';
import {goods} from '../src/life/goods.js';
import {open} from '../src/life/screen.js';
import {slot} from '../src/life/calendar.js';
import * as pack from '../src/game/pack-trades.js';
import {quests as story} from '../src/game/story-acts.js';
import {faults,Quests} from '../src/game/quests.js';
import {all,clashes} from '../src/game/packs.js';
import {walks} from '../src/game/talk-script.js';
import {prepareWorld} from '../tools/city-geometry.mjs';
import {heightAt} from '../src/world/athens_heightfield.js';
import {lifeHost} from './support/life-host.mjs';
import {drive,finish} from './support/trade-bots.mjs';
const names=Object.keys(tradeWorks),classes=Object.fromEntries(await Promise.all(names.map(async n=>[n,await tradeWorks[n]()])));
const fakes=Object.fromEntries(names.map(n=>[n,async()=>class{constructor(life,opts,done){this.life=life;this.opts=opts;this.done=done}start(){}stop(){}update(){}}]));
const rig=()=>{const r=lifeHost({plugins:[trades],works:fakes,lessons:all.lessons});r.life.begin();return r};
const ask=(r,p,x,how,score,detail={})=>trades.ended(r.life,byId.get(p),x,{paid:false,own:false,l:trades.level?.(r.life)??r.life.skill.level(byId.get(p).skill),...how},score,detail);

test('a good hand does better than a middling one, and that one better than a clumsy one',()=>{
  for(const n of names){const at=k=>[1,2,3].map(seed=>{const {life}=rig();const w=new classes[n](life,{},()=>{});w.begin();return finish(drive(w,k,seed)??w,{}).score}).reduce((a,b)=>a+b)/3;
    const [p,m,b]=['perfect','average','bad'].map(at);assert.ok(p>=.9,n+' perfect '+p);assert.ok(m>.4&&m<=p+.001,n+' average '+m);assert.ok(b<.4&&b<m,n+' bad '+b)}
});

// What a hand did in one sitting, by the second, played again at another pace.
// The frames come as they come: smooth, slow, or by fits and starts.
const paces={smooth:[1/120],slow:[1/30],uneven:[.016,.016,.033,.016,.050]};
function record(n,seed,who='perfect'){
  const {life}=rig();const w=new classes[n](life,{seed},()=>{}),log=[];let t=0,inside=false;w.begin();const press=(w.press??(()=>{})).bind(w);
  w.press=k=>{if(!inside)log.push([t,'press',k]);inside=true;try{return press(k)}finally{inside=false}};
  drive(w,who,seed);const played=w.update.bind(w);let was='';
  // The bot sets the keys inside update(): what is held after it was held from its start.
  w.update=dt=>{played(dt);const now=[...w.keys].sort().join();if(now!==was)log.push([t,'keys',(was=now).split(',').filter(Boolean)])};
  while(w.stage!=='show'&&t<200){w.update(1/120);t+=1/120}return {log,score:w.score,life};
}
function replay(n,seed,log,frames){
  const {life}=rig();const w=new classes[n](life,{seed},()=>{});w.begin();w.start();let t=0,i=0,f=0;
  while(w.stage!=='show'&&t<220){while(i<log.length&&log[i][0]<=t){const [,kind,k]=log[i++];if(kind==='press')w.press?.(k);else{w.keys.clear();for(const x of k)w.keys.add(x)}}const dt=frames[f++%frames.length];w.update(dt);t+=dt}
  return w.score??0;
}
test('the same hands do the same work at 120 frames, at 30, and at uneven ones',()=>{
  for(const n of names){
    // Somebody who sees and answers, at each pace.
    const see=Object.fromEntries(Object.entries(paces).map(([k,f])=>[k,['perfect','average'].map(who=>[1,2,3,4].map(seed=>{const {life}=rig();const w=new classes[n](life,{seed},()=>{});w.begin();drive(w,who,seed);let t=0,i=0;while(w.stage!=='show'&&t<220){const dt=f[i++%f.length];w.update(dt);t+=dt}return w.score??0}).reduce((a,b)=>a+b)/4)]));
    // And the very same keys at the very same seconds, blind.
    const {log,score}=record(n,2,'average'),blind=Object.entries(paces).map(([k,f])=>[k,replay(n,2,log,f)]);
    console.log(n.padEnd(6),Object.entries(see).map(([k,v])=>k+' '+v.map(x=>x.toFixed(2)).join('/')).join('  '),'| blind',score.toFixed(2),blind.map(([k,v])=>v.toFixed(2)).join(' '));
    for(const [k,v] of Object.entries(see))for(const i of [0,1])assert.ok(Math.abs(v[i]-see.smooth[i])<.15,`${n} at ${k} frames: ${v} and ${see.smooth}`)}
});
test('a key is answered in the very next picture',()=>{
  // The picture as a list of strokes: if two lists differ, one sees it.
  const strokes=w=>{const out=[],grad={addColorStop(){}};const g=new Proxy({canvas:{width:1440,height:900}},{get:(o,k)=>k in o?o[k]:k==='measureText'?s=>({width:String(s).length*8}):/^create/.test(String(k))?()=>grad:(...a)=>{out.push(String(k)+a.map(v=>typeof v==='number'?v.toFixed(3):'').join())},set:(o,k,v)=>{out.push(String(k)+v);o[k]=v;return true}});w.paint(g);return out.join('|')};
  globalThis.Path2D??=class{moveTo(){}lineTo(){}arc(){}closePath(){}bezierCurveTo(){}quadraticCurveTo(){}ellipse(){}rect(){}addPath(){}};
  for(const n of names){let seen=false;
    for(const at of [1,3,6,9]){for(const key of ['act','up','right','left','down','alt']){
      const make=()=>{const {life}=rig();const w=new classes[n](life,{seed:2},()=>{});w.begin();Object.assign(w,{W:1440,H:900,wide:true,scale:1.5,L:-480,R:480,top:0,B:600});w.start();let t=0;const d=drive(w,'perfect',2);while(t<at){d.update(1/60);t+=1/60}return w};
      const a=make(),b=make();a.keys.clear();b.keys.clear();b.keys.add(key);classes[n].prototype.press?.call(b,key);
      classes[n].prototype.update.call(a,1/60);classes[n].prototype.update.call(b,1/60);if(strokes(a)!==strokes(b)){seen=true;break}}if(seen)break}
    assert.ok(seen,n+' shows nothing in the next picture')}
});
test('a beat may be about a tenth of a second early or late',()=>{
  for(const n of ['Row','Bowl']){const {log,score}=record(n,2);for(const off of [-.09,.09]){const v=replay(n,2,log.map(([t,...r])=>[Math.max(0,t+off),...r]),paces.uneven);console.log(n,off,v.toFixed(2));assert.ok(v>score-.35,n+' '+off+': '+v)}}
});
test('work pays once a day, never more than twice in all, and never for nothing',()=>{
  const r=rig(),{life}=r,x=byId.get('wheel').pieces[0];life.s.obols=0;const before=life.purse.obols;
  trades.ended(life,byId.get('wheel'),x,{paid:true,own:false,l:0},.9,{});const one=life.purse.obols-before;assert.equal(one,pay(byId.get('wheel'),0,.9));
  let asked=0;life.work=()=>{asked++};trades.do(life,byId.get('wheel'),x,{paid:true});assert.equal(asked,0,'the same trade twice');
  trades.do(life,byId.get('bread'),byId.get('bread').pieces[0],{paid:true});assert.equal(asked,1);trades.ended(life,byId.get('bread'),byId.get('bread').pieces[0],{paid:true,own:false,l:0},.9,{});
  trades.do(life,byId.get('bowl'),byId.get('bowl').pieces[0],{paid:true});assert.equal(asked,1,'a third trade on one day');
  for(let i=0;i<9;i++)trades.ended(life,byId.get('wheel'),x,{paid:false,own:false,l:1},1,{});assert.equal(life.purse.obols-before,one+pay(byId.get('bread'),0,.9),'practice brings no money');
  const c=life.purse.obols;trades.ended(life,byId.get('wheel'),x,{paid:false,l:0},null);assert.equal(life.purse.obols,c,'walked away');
  // The two best paid pieces of one day, by the skill of his hands.
  const day=[0,1,2,3,4].map(l=>places.map(p=>pay(p,l,1)).sort((a,b)=>b-a).slice(0,2).reduce((a,b)=>a+b));console.log('best day by level',day.join(' '),'obols');
  assert.ok(day[0]>=4&&day[4]<=15);for(const p of places)for(const s of [0,.5,1])for(let l=0;l<5;l++)assert.ok(pay(p,l,s)>=1&&pay(p,l,s)<=8);
});
test('from his own clay to something on a shelf',()=>{
  const {life}=rig(),m=life.mine('trades'),wheel=byId.get('wheel');life.satchel.add('clay',1,{force:true});life.satchel.add('wood',3,{force:true});const cups=life.satchel.count?.('cup')??0;
  trades.ended(life,wheel,wheel.pieces[0],{own:true,l:0},.9,{});assert.equal(m.raw.cup,3);assert.ok(!life.satchel.has('clay',1));
  trades.ended(life,byId.get('paint'),{id:'own'},{own:true,l:0},.9,{});assert.deepEqual([m.raw.cup,m.raw.painted],[2,1]);
  trades.ended(life,byId.get('kiln'),{id:'own'},{own:true,l:0},.9,{survive:1});assert.ok(life.satchel.has('cup',2)&&life.satchel.has('painted',1));assert.equal(m.raw.cup+m.raw.painted,0);assert.equal(cups,0);
  for(const p of places)for(const x of p.pieces)if(x.raw)assert.ok(goods[x.raw[0]]);
});
test('a marked piece comes back to him, once',()=>{
  const r=rig(),{life}=r,m=life.mine('trades');for(const kind of Object.keys(called)){assert.ok(seen.some(s=>s.kinds.includes(kind)),kind)}
  m.pieces.push({kind:'painted',at:life.s.slot,due:life.s.slot+2,where:null,met:false});for(let i=0;i<3;i++){life.s.slot++;trades.dawn(life,[])}
  const s=seen.find(s=>s.id===m.pieces[0].where);assert.ok(s);r.go(...s.at);const o=r.offers().find(o=>o.id.startsWith('mark:'));assert.ok(o);o.act();assert.ok(m.pieces[0].met);assert.ok(!r.offers().some(o=>o.id.startsWith('mark:')));
});
test('the page at every workplace opens, says something and offers work',()=>{
  const r=rig(),{life}=r;let opened=0;
  for(const p of places){r.go(...p.at);r.host.setHour((p.hours[0]+1)%24);if(p.months)life.s.slot=p.months[0]*6+2;assert.ok(isOpen(p,life),p.id);const o=r.offers().find(o=>o.id==='trade:'+p.id);assert.ok(o,p.id);const t=performance.now();o.act();assert.ok(performance.now()-t<200);opened++;life.close?.()}
  assert.equal(opened,places.length);
  life.s.slot=slot('Poseideon',1,1);r.host.setHour(9);for(const id of ['quay','row','press'])assert.ok(!isOpen(byId.get(id),life),id+' in the blockade');
});
test('a broken save does no harm',()=>{
  for(const bad of [null,4,'x',[],{did:4,day:'x',raw:[],pieces:{}},{did:{wheel:{n:'a',good:-3,best:1e9}},day:{slot:'z',paid:['gone','wheel']},raw:{cup:1e9},pieces:[{kind:'gone'},null,{kind:'cup',where:'moon'}],marked:NaN}])assert.doesNotThrow(()=>{const s=trades.clean(bad);assert.deepEqual(trades.clean(JSON.parse(JSON.stringify(s))),s)});
});
test('the side matters hang together and everybody can be reached',async()=>{
  assert.deepEqual(clashes(),[]);assert.deepEqual(faults(pack.quests,pack.scenes),[]);
  for(const l of places)assert.ok(all.lessons.has(l.lesson),l.lesson);for(const q of pack.quests){assert.ok(pack.evidence[q.id].known.length&&pack.evidence[q.id].ours);for(const s of q.steps){if(s.lesson)assert.ok(pack.lessons[s.lesson],s.lesson);if(s.work)assert.ok(tradeWorks[s.work])}}
  for(const [id,l] of Object.entries(pack.lessons)){assert.ok(l.text.split(/\s+/).length<=70,id);assert.ok(['attested','inferred','disputed'].includes(l.sure)&&l.source)}
  const words=o=>typeof o==='string'?[o]:typeof o==='function'?[]:Object.values(o??{}).flatMap(words),said=[...words(places),...words(seen),...words(pack.quests),...words(pack.evidence),...words(pack.lessons)];
  for(const s of Object.values(pack.scenes))for(const w of walks(s))for(const b of w.said){if(b.who)assert.ok(s.who.includes(b.who)&&(b.who==='lykos'||pack.people[b.who]));said.push(b.text,b.say)}
  for(const t of said.filter(Boolean))assert.doesNotMatch(t,/—|'|undefined/,t);
  for(const a of pack.asks){const ends=[...walks(pack.scenes[a.scene])].map(w=>w.flags[a.flag]);assert.ok(ends.includes('no')&&ends.some(e=>e!=='no'),a.scene)}
  const {world}=await prepareWorld(),free=(x,z,r)=>{const y=heightAt(x,z);return y>.16&&!world.resolveCapsule(x,z,y,r,1.75,null).hitCount},near=([x,z])=>{for(let i=0;i<24;i++){const a=i*2.39996,r=.6+1.8*(i/24);if(free(x+Math.cos(a)*r,z+Math.sin(a)*r,.35))return true}return false};
  const wrong=[...pack.cast.filter(c=>!free(...c.at,.2)).map(c=>c.id),...Object.entries({...pack.spots,...Object.fromEntries(seen.map(s=>[s.id,s.at]))}).filter(([,p])=>!near(p)).map(([id])=>id+' cannot be reached')];
  for(const [i,a] of pack.cast.entries())for(const b of all.cast)if(a!==b&&a.id!==b.id&&!b.with&&Math.hypot(a.at[0]-b.at[0],a.at[1]-b.at[1])<1)wrong.push(a.id+' stands on '+b.id);
  assert.deepEqual(wrong,[]);
});
test('the press that opens a page does not take the first thing on it',()=>{
  const r=rig();let took=0;open(r.life,{title:'x',onKey:()=>!!++took});
  r.life.input({code:'KeyE',timeStamp:performance.now()-5,preventDefault(){}});assert.equal(took,0);
  r.life.input({code:'KeyE',timeStamp:performance.now()+5,preventDefault(){}});assert.equal(took,1);
});
test('a work that is closed before its end pays nothing and writes nothing down',()=>{
  const {life}=rig();let got;const w=new classes.Row(life,{},s=>{got=s});w.begin();w.close();assert.equal(got,null);
});
