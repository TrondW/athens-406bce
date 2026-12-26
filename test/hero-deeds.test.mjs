// What happens when one thing his body does is broken off by another, when a word or a purchase calls for his hands,
// when he jumps a stride too early at something low, and when somebody runs into him.
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {climbLab} from './support/climb-lab.mjs';
import {emit} from '../src/game/bus.js';
import {gestures,HABITS,aimAt} from '../src/game/hero-gestures.js';
import {looks} from '../src/game/hero-props.js';
import {basin,BASIN,water} from '../src/life/water/index.js';
import {fountainHouses} from '../src/city/civic-fixtures.js';
import {goods} from '../src/life/goods.js';

const lab=await climbLab(),{rig,w,hero,wall,build,place,go}=lab,m=hero.motion,{pose}=m,KEYS=['KeyW','ShiftLeft','Space'];
const up=()=>KEYS.forEach(k=>rig.up(k)),run=n=>{for(let i=0;i<n;i++)w.update(1/60)},clear=()=>{up();build([]);place();hero.gesture=null;run(20)};
// Where in a gesture he is farthest from standing.
// Down at the ground is a smaller part of picking up since the way into the bag is shown to its end: 1.1 s of 3.6.
const DEEP={pickup:.31,take:.31,fetch:.35,reach:.45,give:.5,receive:.3,pay:.5,clasp:.4,knock:.4,drink:.24,sip:.45,eat:.3,thanks:.5,greet:.45,wave:.45,point:.5,push:.5,wipe:.4,bow:.4,barred:.4,talk:.3,listen:.5};
// The billet for the kiln is left out: it is slung in one second, and nothing in the game breaks it off.
const names=Object.keys(gestures).filter(n=>n!=='take'&&n!=='throw');

/** The way of hips, head and hands from one picture to the next, seen from where he goes: his own travel is taken off. */
function through(first,then,wait=0){
  clear();run(wait);if(first){hero.play(first);run(Math.round(gestures[first].time*60*(DEEP[first]??.5)))}else run(60);const was={},top={hip:0,head:0,hand:0};let travel=null;then();
  for(let i=0;i<55;i++){
    w.update(1/60);const at={hip:pose.P('Pelvis'),head:pose.P('Head'),L:pose.hold('L'),R:pose.hold('R')};
    for(const [k,p] of Object.entries(at)){const q=was[k];if(q){const n=k==='L'||k==='R'?'hand':k,d=100*Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);if(d>top[n]){top[n]=d;top[n+'At']=(i/60).toFixed(2)+k}}was[k]=p.clone()}
  }
  void travel;up();return top;
}
test('every gesture broken off at its deepest goes over into a walk, a run and a talk without a leap',()=>{
  const bad=[],own={};
  // What his arms and head do by themselves when he sets out from standing is no fault of the gesture.
  const ways= [['walk',()=>rig.down('KeyW')],['run',()=>{rig.down('ShiftLeft');rig.down('KeyW')}],['talk',()=>hero.play('talk')]];
  for(const [how,then] of ways)own[how]=through(null,then);
  for(const n of names)for(const [how,then] of ways){
    if(how==='talk'&&n==='talk')continue;const t=through(n,then),o=own[how];
    const hand=6+o.hand,body=3;
    if(t.hand>hand||t.head>body+o.head||t.hip>body+o.hip)bad.push(`${n}>${how} hip ${t.hip.toFixed(1)} head ${t.head.toFixed(1)}@${t.headAt} hand ${t.hand.toFixed(1)}@${t.handAt}`);
  }
  assert.equal(bad.length,0,bad.join(' | '));
});
test('and into every other gesture',()=>{
  const bad=[],to=['greet','pay','give','wave','nape','point','clasp','sip'];let at=0;
  // Breath and weight are never the same twice when he begins: 24 moments, four seconds in all. From the nape into a wave, the longest way round, each of them; every other pair has one of its own.
  const go=(n,o,k)=>{const t=through(n,()=>hero.play(o),10*k);if(t.hand>7.5||t.head>3||t.hip>3)bad.push(`${n}>${o} from ${10*k} hip ${t.hip.toFixed(1)} head ${t.head.toFixed(1)} hand ${t.hand.toFixed(1)}@${t.handAt}`)};
  for(let k=0;k<24;k++)go('nape','wave',k);
  for(const n of names)for(const o of to)if(n!==o)go(n,o,7*at++%24);
  assert.equal(bad.length,0,bad.join(' | '));
});
test('told to go, he goes: a tenth of a second from any gesture',()=>{
  for(const n of ['pickup','drink','belt','nape','pay','talk','receive']){clear();hero.play(n);run(Math.round(gestures[n].time*60*(DEEP[n]??.5)));rig.down('KeyW');let t=0;while(t<60&&m.speed<.05){w.update(1/60);t++}up();assert(t<=8,`${n}: ${t} pictures`)}
});
test('he pays, takes what he has bought, and puts it away; and walks off from it at any time',()=>{
  clear();m.time+=20;emit('life:bought',{id:'bread',n:1,obols:1});assert.equal(m.act,'pay');const seen=new Set();let i=0;for(;i<600&&(hero.gesture||m.jolt.next.length);i++){w.update(1/60);seen.add(m.act)}
  assert(seen.has('receive'),'the loaf comes into his hand');assert(i/60>5&&i/60<8.5,`${(i/60).toFixed(1)} s`);
  clear();m.time+=20;emit('life:sold',{id:'cup'});assert.equal(m.act,'give');run(30);rig.down('KeyW');run(40);up();run(120);assert(!m.jolt.next.length&&m.act!=='receive','who walks away takes nothing more');
  for(const id of Object.keys(goods))assert.equal(typeof looks(id),'string');
});
test('the thing leaves its place when the hand has closed on it',()=>{
  clear();let gone=null;const p=m.toWorld(-.10,.50,pose.P('Head').clone());p.y=m.y+.85*m.scale;assert(m.jolt.hands('fetch',[],{what:'loaf',at:p,taken:()=>{gone=0},again:true}));let d=9;for(let i=0;i<120&&!gone;i++){const had=gone!==null;w.update(1/60);if(gone!==null&&!had){const h=pose.hold('R');gone=d=h.distanceTo(m.toLocal(p,h.clone()))+1e-6}}
  assert(d<.06,`${d}`);
});
test('a greeting before the first word, once in ten minutes',()=>{
  clear();const p=w.worldPos,who={x:p.x+.2,y:0,z:p.z-1.3,look:{tall:1}},a=hero.converse(null,who);assert.equal(m.act,'greet');a.says('me');assert.equal(m.act,'greet','the hand comes down first');run(100);assert.equal(m.act,'talk');a.end();run(120);
  const b=hero.converse(null,who);assert.equal(m.act,'nod');b.end();run(60);
});
test('low things are taken from a walk and a run, jumped at a stride or two before',()=>{
  for(const deep of [.4,3])for(const high of [.5,.7,.92,1.05])for(const [how,gaps] of [['stand',[.45,.55]],['walk',[.6,.95,1.4]],['run',[.6,1.3,2]]])for(const gap of gaps){
    wall(high,deep,{at:6});const r=go({how,at:6,gap});assert(deep>1?r.end.y>high-.05:r.end.z>6+deep,`${high} m high, ${deep} deep, ${how} from ${gap}: he stands at ${r.end.z.toFixed(2)}, ${r.end.y.toFixed(2)} high`);
  }
});
test('hit hard where he stands he takes one step, looks who it was, and leaves his hands alone for a while',()=>{
  clear();run(180);m.stand.next=.1;run(40);emit('bump',{force:'run',x:Math.cos(m.yaw)*.6,z:-Math.sin(m.yaw)*.6,side:1});let turn=0,step=0,idle=0;const x=m.feet.map(f=>[f.P.x,f.P.z]);
  for(let i=0;i<230;i++){w.update(1/60);const l=pose.P('Head');void l;m.feet.forEach((f,k)=>{step=Math.max(step,Math.hypot(f.P.x-x[k][0],f.P.z-x[k][1]))});if(m.jolt.eyes)turn=Math.max(turn,Math.abs(m.jolt.eyes.yaw));if(hero.gesture?.idle)idle++}
  assert(step>.08&&step<.45,`${step.toFixed(2)} m`);assert(turn>.6);assert.equal(idle,0);
});
test('either hand has its habits, and plain standing has more of his time than they',()=>{
  clear();const seen=new Set();let busy=0;const n=60*240;for(let i=0;i<n;i++){w.update(1/60);if(hero.gesture?.idle){busy++;seen.add(m.act)}}
  assert([...seen].some(a=>/L$/.test(a)),[...seen].join());assert(busy/n<.55&&busy/n>.15,`${(100*busy/n).toFixed()} %`);assert(HABITS.length>=12);void aimAt;
});
test('at the spring his hands come into the water, wherever before the basin he stands',()=>{
  for(const f of fountainHouses)for(const [u,v] of [[0,1.66],[1.2,1.64],[-1.3,1.7]]){
    const s=Math.sin(f.rotY),c=Math.cos(f.rotY),x=f.x+u*c+v*s,z=f.z-u*s+v*c,b=basin(x,z);assert(b,`${u} ${v}`);assert(!basin(f.x-v*s*1.5,f.z-v*c*1.5),'not from behind');
    clear();const ground=w._feetY;w.enterAt(x,z,f.rotY,-.1);w.setThirdPerson(true);for(let i=0;i<30;i++)w.update(1/60);
    // His ground here is level; in the city the lowest step may lift him by a hand or two.
    let took=false,best=9;assert(hero.hands('drink',[],{at:{...b.dip,y:ground+BASIN.water},again:true,taken:()=>{took=true}}));
    for(let i=0;i<110;i++){w.update(1/60);if(!m.goal)continue;const g=m.toLocal(m.goal,pose.P('Head').clone()),l=pose.hold('L'),r=pose.hold('R');best=Math.min(best,Math.hypot((l.x+r.x)/2-g.x,(l.y+r.y)/2-g.y,(l.z+r.z)/2-g.z))}
    assert(took&&best<.045,`${best.toFixed(3)} from ${u} ${v}`);
  }
});
test('at the spring it is offered, not while he drinks, and what he thinks of it comes when he has drunk',()=>{
  const f=fountainHouses[0],s=Math.sin(f.rotY),c=Math.cos(f.rotY),at={x:f.x+1.8*s,z:f.z+1.8*c},said=[],own=water.fresh(),man={gesture:null,hands:()=>(man.gesture={},true)};
  const life={mine:()=>own,host:{at:()=>at,hero:man,aside:t=>said.push(t),sound(){}}},offered=()=>{let o=null;water.offers((p,r,make)=>{o=make()},life);return o};
  const o=offered();assert.equal(o.text,'Drink');assert(o.act());assert.equal(offered(),null);water.update(1,life);assert.equal(said.length,0);water.update(3,life);assert.equal(said.length,1);
  man.gesture=null;at.x+=9;assert.equal(offered(),null);
});
