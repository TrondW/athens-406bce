// The screen of the game: what E belongs to, what is said, the book, the saves.
import test from 'node:test';
import assert from 'node:assert/strict';
import {Chooser,others} from '../src/life/hud/choose.js';
import {Queue,reading} from '../src/life/hud/queue.js';
import {plugin as hud} from '../src/life/hud/index.js';
import {book,lastTime} from '../src/life/hud/pages.js';
import {moonOf,dayLine} from '../src/life/hud/moon.js';
import {shut,inside} from '../src/life/hud/gates.js';
import {date} from '../src/life/calendar.js';
import * as saves from '../src/ui/saves.js';
import {fresh,load,save} from '../src/game/save.js';
import {MapMemory,signs} from '../src/ui/map-memory.js';
import {cleanSettings,defaults} from '../src/ui/settings.js';
import {actions,hands,cleanKeys,translation} from '../src/game/hero-controls.js';
import {words} from '../src/ui/coach.js';
import {lifeHost} from './support/life-host.mjs';
const shop=()=>{const box={};return {box,getItem:k=>box[k]??null,setItem:(k,v)=>{box[k]=v},removeItem:k=>{delete box[k]}}};
const thing=id=>({id,text:'Take',name:id,act(){}});
// Frames as they come on a busy machine.
const uneven=[16,16,33,16,50].map(x=>x/1000);
/** Two things beside each other; the eye trembles between them. Returns how often E changed its mind. */
function tremble(frames,sway,seconds=20){
  const c=new Chooser();let t=0,next=0,was=null,changes=0;
  for(let i=0;t<seconds;i++){
    t+=frames[i%frames.length];if(t<next)continue;next=t+.1;
    const a=Math.sin(t*7.3)*sway;c.look(0,0,Math.sin(a),-Math.cos(a));c.see([-.6,-2],3,()=>thing('left'));c.see([.6,-2],3,()=>thing('right'));
    const n=c.pick(t);assert.ok(n);if(was&&n.id!==was)changes++;was=n.id;
  }
  return changes;
}
test('what E does never flickers between two things, with even or uneven frames',()=>{
  for(const f of [[1/120],[1/60],[1/30],uneven])assert.equal(tremble(f,.12),0);
});
test('words that have just come up stay for .8 s, but a greeting gives way to an errand at once',()=>{
  const c=new Chooser(),see=(yaw,l={},r={})=>{c.look(0,0,Math.sin(yaw),-Math.cos(yaw));c.see([-1,-1.8],3,()=>({...thing('left'),...l}));c.see([1,-1.8],3,()=>({...thing('right'),...r}))};
  for(const [light,at] of [[false,.8],[true,.2]]){c.now=null;see(-.5);c.pick(0);let t=0;do{t+=.05;see(.5,{light})}while(c.pick(t).id==='left'&&t<3);assert.ok(Math.abs(t-at)<.11,light+' '+t)}
  c.look(0,0,0,-1);c.see([1,-1.8],3,()=>null);assert.equal(c.pick(9),null,'what is gone is gone at once');
});
test('a real turn of the head changes it, after 150 ms and not before',()=>{
  const c=new Chooser(),see=yaw=>{c.look(0,0,Math.sin(yaw),-Math.cos(yaw));c.see([-1,-1.8],3,()=>thing('left'));c.see([1,-1.8],3,()=>thing('right'))};
  see(-.5);assert.equal(c.pick(-1).id,'left');see(-.5);c.pick(0);see(.5);assert.equal(c.pick(.1).id,'left');see(.5);assert.equal(c.pick(.2).id,'left');see(.5);assert.equal(c.pick(.26).id,'right');
});
test('the other things are at most five, each once',()=>{
  const first={...thing('a'),more:[1,2,3,4,1].map(i=>({text:'Do '+i,act(){}}))},o=others(first,[first,thing('b'),thing('c')]);
  assert.equal(o.length,5);assert.equal(new Set(o.map(x=>x.text)).size,5);
});
test('one thing is said at a time, never into a talk, and sums are added up',()=>{
  let hush=false;const shown=[],q=new Queue({show:n=>shown.push(n),hide(){},quiet:()=>hush});
  q.push({kind:'coin',key:'coin',by:-2,text:'a'});q.push({kind:'coin',key:'coin',by:-1,text:'b'});q.push({kind:'note',text:'heard'});
  hush=true;q.update(.1);assert.equal(shown.length,0);hush=false;for(let i=0;i<8;i++)q.update(.1);assert.equal(shown.length,1);q.update(.1);assert.equal(shown.length,1);
  for(let t=0;t<20;t+=.05)q.update(.05);assert.equal(shown.length,2);assert.equal(shown.find(n=>n.kind==='coin').by,-3);
  assert.ok(reading({kind:'note',text:'x'.repeat(100)})>=6);
});
test('when sums are added up, all they were for is named, or none of it',()=>{
  const told=(...sums)=>{let hush=true;const shown=[],q=new Queue({show:n=>shown.push(n),hide(){},quiet:()=>hush});for(const [by,why] of sums)q.push({kind:'coin',key:'coin',by,why});hush=false;for(let i=0;i<20;i++)q.update(.1);assert.ok(shown.length<2);return shown[0]&&[shown[0].by,shown[0].why]};
  assert.deepEqual(told([-3,'Staff from Kydon']),[-3,'Staff from Kydon']);
  // Paid 32 drachmas, and the last of it was a staff for three obols.
  assert.deepEqual(told([-90,'Cream tunic from Melitta'],[-48,'Laced sandals from Dexias'],[-51,'Woven belt from Kleiso'],[-3,'Staff from Kydon']),[-192,'']);
  assert.deepEqual(told([-90,'Cream tunic from Melitta'],[-3,'Staff from Kydon']),[-93,'Cream tunic from Melitta, Staff from Kydon']);
  assert.deepEqual(told([-2,'Bread'],[-2,'Bread'],[-2,'Bread']),[-6,'Bread']);
  assert.deepEqual(told([-4,''],[-3,'Staff from Kydon']),[-7,'']);assert.deepEqual(told([-3,'Staff from Kydon'],[-4,undefined]),[-7,'']);
  assert.deepEqual(told([12,'Porter'],[-3,'Staff from Kydon']),[9,''],'earned and paid');assert.equal(told([3,'a'],[-3,'b']),undefined);
});
test('one book: every page opens, and a page of somebody else replaces a plain one',()=>{
  const t=lifeHost({plugins:[hud,{id:'x',pages:[{id:'people',name:'People',order:20,make:()=>['theirs']}]}]});t.life.s.open=true;
  const all=book(t.life);assert.equal(new Set(all.map(p=>p.id)).size,all.length);assert.equal(all.find(p=>p.id==='people').make(t.life)[0],'theirs');
  for(const p of all){const k=[p.make(t.life)].flat();assert.ok(k.length||['heard','story'].includes(p.id),p.id)}
  assert.deepEqual([...all].sort((a,b)=>a.order-b.order),all);assert.ok(Array.isArray(lastTime(t.life)));
});
test('the moon keeps the month, and nobody counts hours',()=>{
  assert.ok(moonOf(1).lit<.05);assert.ok(moonOf(15).lit>.95);assert.ok(moonOf(30).lit<.05);assert.ok(moonOf(6).grows&&!moonOf(24).grows);
  assert.equal(dayLine(date(8)),'The 12th of Metageitnion, near full moon');
});
test('the gates are open from first light until dark',()=>{
  assert.ok(shut(3,8)&&shut(21,8)&&!shut(12,8));assert.ok(inside(-318,-425));assert.equal(inside(-6660,3860),false);
});
test('three places for a story, and a file that comes back whole',()=>{
  const s=shop(),g=fresh();assert.equal(saves.put(1,g,s),false);g.begun=true;g.act=2;g.done=['ashore'];
  assert.ok(saves.put(2,g,s));assert.equal(saves.put(4,g,s),false);assert.deepEqual(saves.list(s).map(x=>x.empty),[true,false,true]);
  assert.ok(saves.take(2,s));assert.equal(load(s).act,2);assert.equal(saves.keep(s),1);
  assert.equal(saves.parse(saves.text(g)).act,2);for(const bad of ['','{','[]','null','{"game":"other"}',5])assert.equal(saves.parse(bad),null);
  saves.drop(2,s);assert.ok(saves.list(s)[1].empty);
});
test('the map keeps his five signs, what he heard and the ways he was told',()=>{
  const s=shop(),m=new MapMemory(s);assert.equal(signs.length,5);for(let i=0;i<5;i++)assert.equal(m.write(i*50,0,'w',i).sign,i);
  m.hear('theatre');m.told('To the gate',['Agora'],[[0,0],[10,10]]);const n=new MapMemory(s);
  assert.deepEqual(n.notes.map(x=>x.sign),[0,1,2,3,4]);assert.ok(n.heard.has('theatre'));assert.equal(n.routes[0].name,'To the gate');
});
test('every layout keeps every key, and the settings cannot be broken',()=>{
  for(const k of ['left','right']){const keys=cleanKeys({key:hands[k],pad:{}});const all=actions.filter(a=>a.key).map(a=>keys.key[a.id]??a.key);assert.equal(new Set(all).size,all.length,k);for(const [id,c] of Object.entries(hands[k]))assert.equal(keys.key[id]??actions.find(a=>a.id===id).key,c,id);assert.ok(translation(keys).size)}
  assert.ok(actions.some(a=>a.id==='more'));
  const s=cleanSettings({text:9,lookPad:-4,arm:'x',day:'no',pressure:1,hand:'three'});assert.equal(s.text,defaults.text);assert.equal(s.lookPad,defaults.lookPad);assert.equal(cleanSettings({text:2}).text,2);
  for(const k of ['arm','day','pressure','hand'])assert.equal(s[k],defaults[k]);
});
test('no hint is longer than eight words',()=>{
  for(const [id,w] of Object.entries(words))for(const t of [w.key,w.touch,[].concat(w.pad).at(-1)])assert.ok(t.split(' ').length<=8,id+': '+t);
});
test('after a talk only the thread that is true now is told, and one passes during a chase',()=>{
  let hush=true;const shown=[],q=new Queue({show:n=>shown.push(n.text),hide(){},quiet:n=>hush&&n?.kind!=='x'});
  q.push({kind:'thread',key:'thread',text:'old'});q.update(.05);hush=false;q.update(.05);q.push({kind:'thread',key:'thread',text:'new'});for(let i=0;i<30;i++)q.update(.05);assert.deepEqual(shown,['new']);
  hush=true;q.clear();q.push({kind:'x',text:'pass'});for(let i=0;i<30;i++)q.update(.05);assert.equal(shown.at(-1),'pass');
});
test('a thumb button answers on touching, once, and still by key',async()=>{
  const {thumb}=await import('../src/ui/thumb.js');
  const make=o=>{const on={},el={addEventListener:(k,f)=>on[k]=f,setPointerCapture(){},getBoundingClientRect:()=>({left:0,right:90,top:0,bottom:50})};let n=0,t=1000,stop=0;const r={on,n:()=>n,pass:ms=>t+=ms,stop:()=>stop};
    r.off=thumb(el,()=>n++,{now:()=>t,...o});r.ev=(k,x=10)=>on[k]({pointerId:1,button:0,clientX:x,clientY:10,preventDefault(){stop++}});return r};
  const a=make();a.ev('touchstart');assert.equal(a.stop(),1);a.ev('pointerdown');assert.equal(a.n(),1);a.pass(900);a.ev('pointerup');a.ev('click');assert.equal(a.n(),1);
  a.ev('click');assert.equal(a.n(),2,'a key or a screen reader');
  let held=0;const b=make({wait:()=>true,held:()=>held++,ms:20});b.ev('pointerdown');assert.equal(b.n(),0);b.ev('pointerup');b.ev('click');assert.equal(b.n(),1);
  b.ev('pointerdown');await new Promise(r=>setTimeout(r,50));b.ev('pointerup');b.ev('click');assert.deepEqual([held,b.n()],[1,1]);
  b.ev('pointerdown');b.ev('pointerup',400);assert.equal(b.n(),1,'slid off');b.ev('pointerdown');b.off();b.ev('pointerup');assert.equal(b.n(),1);
});
test('between two acts the page Now still says where he can sleep, and marks the way',async()=>{
  const {now}=await import('../src/life/hud/pages.js'),{rests}=await import('../src/game/story-rest.js'),{spots}=await import('../src/game/story-acts.js');
  for(const r of Object.values(rests))assert.ok(r.title&&r.task&&r.where);
  const {life,host}=lifeHost({plugins:[hud]});const went=[];
  host.story={resting:{...rests[1],at:spots.porch},wayTo:at=>went.push(at)};host.xp={closeMenu(){},map:{showMark(){}}};
  const text=now(life).map(e=>e?.text??'').join(' ');
  assert.match(text,/porch at the top of the Agora/);assert.doesNotMatch(text,/nothing he has to do just now/);
  const find=now(life).flatMap(e=>e?.all?.(k=>k.tag==='button'&&k.text==='Find it')??[])[0];find.click();
  assert.deepEqual(went[0],spots.porch);
});
test('nobody is offered a talk through a house wall, but an errand is never held back by one',async()=>{
  const {walled}=await import('../src/ui/moments.js');
  const xp=(free)=>({walker:{worldPos:{x:0,y:1.6,z:0}},collision:{raycastCameraArm:()=>free}}),o={id:'meet:sostratos',text:'Talk'};
  assert.equal(walled(xp(.4),o,[3,0]),true);assert.equal(walled(xp(1),o,[3,0]),false,'nothing in between');
  assert.equal(walled(xp(.4),o,[.8,0]),false,'at arm’s length');
  assert.equal(walled(xp(.4),{...o,errand:true},[3,0]),false);assert.equal(walled(xp(.4),{id:'talk:philinna'},[3,0]),false);
});
