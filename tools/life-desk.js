// The game's pages on a table, with no city behind them. window.DESK:
//   life, host, quests, state     the same objects as in the game
//   go(x,z)   stand somewhere; offers() what can be done there; act(i=0) do it
//   hours(n)  let hours pass; day(n=1) let days pass; hour(h) set the light
//   give(r)   life.give; key(code), pad(act,way) as the page would send them
//   say       everything that was said, newest last
import {h} from '../src/ui/h.js';
import {Quests} from '../src/game/quests.js';
import {fresh} from '../src/game/save.js';
import {all} from '../src/game/packs.js';
import {quests as story} from '../src/game/story-acts.js';
import {Life} from '../src/life/life.js';
import {plugins,works} from '../src/life/plugins.js';
const root=document.getElementById('xp'),say=[],holds=new Set(),pos={x:-616,z:-786,y:0,yaw:0};let hour=8.5,device='keyboard';
const state=fresh();state.begun=true;state.act=2;state.done=['ashore'];
const prompt=h('button.prompt',{hidden:true}),aside=h('p.aside',{hidden:true}),card=h('section.card',{hidden:true});root.append(prompt,aside,card);let asideFor=0,cards=null;
const line=(t,s=5)=>{say.push(t);aside.textContent=t;aside.hidden=false;asideFor=s};
const next=()=>{const c=cards?.shift();if(!c){card.hidden=true;const f=cards?.done;cards=null;holds.delete('card');return f?.()}say.push(c.text??c.title);card.hidden=false;card.replaceChildren(h('div.card-in',null,c.small&&h('small',null,c.small),c.title?h('h2',null,c.title):h('p',null,c.text)))};
card.onclick=next;
const host={h,root,state,get quests(){return quests},folk:[],cast:{people:new Map(),has:()=>true,head:()=>({x:pos.x,z:pos.z,y:1.6}),place(){},remove(){},clip(){},look(){},walk(){}},at:()=>({...pos}),look:()=>({x:0,y:0,z:-1}),ground:()=>0,hour:()=>hour,setHour(v){hour=((v%24)+24)%24},
  hold:w=>holds.add(w),free:w=>holds.delete(w),aside:line,toast:line,sound(){},audio:null,save(){},season(){},weather(){},travel(v){pos.x=v[0];pos.z=v[1]},wayTo(){},place(){},
  card(list,done){cards=list.slice();cards.done=done;holds.add('card');next()},talk(scene,done){line('('+scene+')');done?.()},device:()=>device,still:()=>true,settings:{}};
const life=new Life(host,{plugins,works,lessons:all.lessons});
const quests=new Quests([...story,...all.quests],state,(event,{quest,step}={})=>{
  if(event==='begin')life.s.since[quest.id]=life.s.slot;if(event==='did'){life.give(step.reward,quest.title);if(step.lesson)life.learn(step.lesson)}
  if(event==='done'){life.give(quest.reward,quest.title);if(quest.lesson)life.learn(quest.lesson)}if(event==='late')life.give(quest.late,quest.title)},w=>life.meets(w));
life.asIf(2);life.start();quests.begin();
const offers=()=>{const out=[];if(!holds.size)life.offers((p,reach,make)=>{const d=Math.hypot(p[0]-pos.x,p[1]-pos.z);if(d<=reach)out.push([d,make()])});return out.filter(o=>o[1]).sort((a,b)=>a[0]-b[0]).map(o=>o[1])};
const DESK=window.DESK={life,host,quests,state,say,offers,holds,cards:next,go(x,z){pos.x=x;pos.z=z;life.notice({...pos,hour});return offers().map(o=>o.text+' '+(o.name??''))},act(i=0){const o=offers()[i];o?.act();return o?.text},
  hours(n){for(let t=0;t<n;t+=.25){host.setHour(hour+.25);life.update(.05)}return hour},hour(v){host.setHour(v);life.update(.05)},day(n=1){for(let i=0;i<n;i++)life.dawn();return life.date},give:r=>life.give(r,'the desk'),
  key(code){if(cards)return next();if(life.busy)return life.input({code,key:code,target:document.activeElement,preventDefault(){},stopPropagation(){}});return life.key(code)},pad:(a,w)=>life.pad(a,w),device(d){device=d;document.body.classList.toggle('touch',d==='touch')}};
addEventListener('keydown',e=>{if(cards)return next();if(life.busy)return life.input(e);if(e.code==='KeyE')return DESK.act();life.key(e.code)});
let last=performance.now();const loop=now=>{const dt=Math.min(.1,(now-last)/1000);last=now;if(asideFor>0&&(asideFor-=dt)<=0)aside.hidden=true;life.update(dt);const o=offers()[0];prompt.hidden=!o;if(o)prompt.replaceChildren(h('kbd',null,'E'),h('strong',null,o.text),h('span',null,' '+(o.name??'')));requestAnimationFrame(loop)};requestAnimationFrame(loop);setInterval(()=>{if(!holds.size)life.notice({...pos,hour})},250);
const b=(t,f)=>document.getElementById('desk').append(h('button',{onclick:f},t));b('+1 day',()=>DESK.day());b('+3 hours',()=>DESK.hours(3));b('+10 dr',()=>DESK.give({obols:60}));
window.__READY=true;
