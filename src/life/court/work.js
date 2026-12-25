// The page of a contest of words. The rules are in contest.js, the words in
// case.js; here are the jar, the benches, the lens and the buttons. In the
// city one looks at the real court over the words. On a page without a city
// the benches are drawn.
import {keycap} from '../inputs.js';
import {Contest,HAND} from './contest.js';
import {cases,cards} from './case.js';
import {court,courtYaw} from './place.js';
import {lens as lensFor,witness} from './lenses.js';
import {Steps} from './stone.js';
import {Lens} from '../sets/lens.js';
import {loud,laughter,pebble} from '../sets/crowd.js';
import {C,SILVER,ground,branch,strokes,shape,pen} from '../works-art/brush.js';
import {figure} from '../works-art/figure.js';
import {openJar,pole,stool,strap} from '../works-art/things.js';
if(globalThis.document?.head&&!document.querySelector('link[data-court]')){const l=document.createElement('link');l.rel='stylesheet';l.dataset.court='';l.href=new URL('./court.css',import.meta.url).href;document.head.append(l)}
const grain=(i,k=1)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
export default class Court{
  constructor(life,opts,end){
    const h=life.host.h,d=cases[opts.case??'court'];Object.assign(this,{life,end,data:d,t:0,h});this.g=new Contest(d,{flags:life.flags??{}});this.calm=!!life.host.settings?.calm||life.pressure!=='full';this.still=!!life.host.still?.();
    this.jury=d.hearers==='jury';this.city=!!life.host.world;this.hush=0;this.mood='still';this.level=1;
    this.moodEl=h('p.court-mood',{role:'status'});this.words=h('p.court-words',{'aria-live':'polite'});this.body=h('div');
    this.jar=h('canvas',{'aria-hidden':'true'});this.jarText=h('span');this.yard=this.city?null:h('canvas.yard',{'aria-hidden':'true'});
    this.el=h('section.court'+(this.city?'':'.drawn'),{role:'dialog','aria-modal':'true','aria-label':d.title},this.yard,
      h('header.court-top',null,h('div',null,h('small',null,d.small),h('h2',null,d.title)),h('button',{onclick:()=>this.leave()},keycap(life.host,'Esc'),'Leave')),
      this.moodEl,h('div.court-low',null,h('div.court-jar',{hidden:!this.jury},this.jar,this.jarText),h('div',null,this.words,this.body)));
  }
  begin(){
    this.life.host.root.append(this.el);this.lens=new Lens(this.life.host);this.set=this.life.byId.get('sets')?.crowd?.('court');this.feel('still');
    this.say('',this.data.opening);this.row([['Go on',()=>this.claim(),true]]);
    // He steps up before all of them, in one picture.
    if(this.jury){this.steps=new Steps(this.life.host);this.look('jury',0,.01);this.steps.up()}
  }
  gone(){this.over=true;for(const id of this.called??[])this.life.host.cast.remove(id);this.steps?.free();this.el.remove();this.set?.hear?.(loud.murmur)}
  leave(){if(this.closing)return;this.finish(null)}
  finish(score,detail){if(this.closing)return;this.closing=true;this.el.style.opacity='0';this.steps?.down();this.wait=.05;this.walks=!!this.steps?.busy;if(this.walks)this.look('jury',0,.8);else{this.lens?.back(.8);this.wait=this.lens?.on&&!this.still?.85:.05}this.score=[score,detail]}
  // ---- what one sees ----
  look(at,n=0,time=1.7){
    const L=this.lens;if(!L?.on||!this.jury)return;const G=61.1,p=([u,h,v])=>{const [x,z]=court(u,v);return [x,G+h,z]},c=this.life.host.engine?.camera,l=lensFor(at,c?.aspect||16/9,n);
    if(l)L.to(p(l.eye),p(l.aim),l.fov,time);this.at=at;
  }
  // Whoever is called stands up between the two stones, and stays there.
  call(id){
    const who=cards[id].who,H=this.life.host,look=H.story?.names?.[who]?.who;if(!who||!look||!H.cast||!this.lens?.on||!this.jury)return -1;
    this.called??=[];let n=this.called.indexOf('court:'+who);if(n<0){n=this.called.length;const [x,z]=court(...witness[n%3]);H.cast.place('court:'+who,{x,z,yaw:courtYaw+Math.PI,clip:id==='karion'?'folded':'idle',who:look,things:[]});this.called.push('court:'+who)}
    return n;
  }
  feel(mood){
    this.mood=mood;this.moodEl.dataset.mood=mood;this.moodEl.textContent=this.data.moods[mood];this.since=this.t;
    this.set?.set(mood,mood==='laugh'?.5:1.1);this.set?.hear(loud[mood]);if(mood==='laugh'&&this.jury)laughter(this.life.host.audio);
  }
  say(who,text){this.words.replaceChildren(who?this.h('small',null,who):'',text)}
  focus(){this.body.querySelector?.('button:not([disabled])')?.focus?.({preventScroll:true})}
  row(list,...more){this.body.replaceChildren(...more,this.h('div.court-row',null,...list.filter(Boolean).map(([t,f,main,off])=>this.h('button'+(main?'':'.quiet'),{onclick:f,disabled:!!off},t))));this.focus()}
  // ---- he speaks first ----
  claim(){
    const c=this.g.claim;if(!c)return this.g.phase==='pick'?this.pick():this.ask();const n=this.g.knots;
    this.say('Timokles',c.text);if(this.at!=='foe')this.look('foe');
    const on=()=>{this.g.go();this.claim()};
    this.row([['Go on',on,true],this.jury&&[n?'Tie a knot at that':'The cord is full',()=>{const r=this.g.tie();if(!r)return;this.life.host.sound?.('note');this.say('',r.text);if(!r.good)this.feel('still');this.row([['Go on',on,true]],this.cord())},false,!n]],this.jury?this.cord():'');
  }
  cord(){const n=this.g.knots,k=this.g.cord.length;return this.h('p.court-knots',null,'He is speaking. If he says something that cannot be true, tie a knot in your cord. '+['No knots left','One knot left','Two knots left','Three knots left'][n]+'.')}
  // ---- five things at most ----
  pick(){
    const g=this.g,on=new Set();this.say('','Two hands, and one of them shakes. He can take five things up on the stone.');this.look('table');
    const go=this.h('button',{onclick:()=>{g.take([...on]);this.ask()},disabled:true},'Step up with nothing yet');
    const b=g.pool.map(id=>this.card(id,e=>{if(on.has(id))on.delete(id);else if(on.size<HAND)on.add(id);else return this.life.host.sound?.('next');e.currentTarget.setAttribute('aria-pressed',on.has(id));go.disabled=!on.size;go.textContent=on.size?'Step up with '+['','one','two','three','four','five'][on.size]:'Step up with nothing yet'},{'aria-pressed':'false'}));
    this.body.replaceChildren(this.h('div.court-hand',null,...b),this.h('div.court-row',null,go));this.focus();
  }
  card(id,f,more={}){const c=cards[id];return this.h('button',{onclick:f,...more},c.name,this.h('small',null,c.what))}
  // ---- his turn ----
  ask(){
    const g=this.g,a=g.ask;this.thinking=true;this.look(['left','right','jury'][g.q%3]);if(this.mood==='laugh')this.feel('still');
    this.say(this.jury?(g.q?'Somebody on the benches':'The herald points at the left-hand stone. A voice from the benches'):'Phanias',a.text);
    const o=g.options(),say=o.filter(x=>x.plain),hand=o.filter(x=>x.card);
    this.body.replaceChildren(this.h('div.court-say',null,...say.map(x=>this.h('button',{onclick:()=>this.play(x.id)},'“'+x.say+'”'))),hand.length?this.h('div.court-hand',null,...hand.map(x=>this.card(x.id,()=>this.play(x.id)))):'');
    this.focus();
  }
  play(id){
    const r=this.g.play(id);if(!r)return;this.thinking=false;this.say('You',r.say);this.look('speak');this.life.host.sound?.('choose');this.stopped=r.stops?6:0;
    const take=()=>{this.feel(r.mood);this.look('jury');this.say('',r.then);this.row([['Go on',()=>r.over?this.last(r):this.ask(),true]])};
    if(r.read)this.row([[r.stops&&this.jury?'The water stands. Listen':'Listen',()=>{const n=this.call(id);if(n<0)this.look('table');else this.look('witness',n,.01);this.say('',r.read);this.row([['Go on',take,true]])},true]]);
    else this.row([['Go on',take,true]]);
  }
  last(r){
    if(!this.jury){const e=this.g.result();Object.assign(this.life.flags,e.flags);this.feel(e.won?'laugh':'murmur');return this.say('Phanias','“Good. That will do.” He leans over the harp again, and turns a peg.'),this.row([['Get up',()=>this.finish(1,e),true]])}
    this.say('',r.dry?'The spout drips, and stops. He was in the middle of it. He closes his mouth.':'He has nothing more to say, and there is still some water in the jar. He lets it run.');this.feel('still');
    this.row([['Wait',()=>this.count(),true]]);
  }
  // ---- pebbles ----
  count(){
    const e=this.e=this.g.result();Object.assign(this.life.flags,e.flags);this.counting=0;this.shown=-1;this.feel('murmur');this.look('table');
    this.say('','They come down the steps one after another, with a fist held over the first jar and a fist held over the second. Nobody can see which hand is empty.');
    this.pebbles=[this.h('strong'),this.h('strong')];this.body.replaceChildren(this.h('p.court-ask',null,'For Lykos ',this.pebbles[0],'. For Timokles ',this.pebbles[1],'.'),this.h('div.court-row',null,this.h('button.quiet',{onclick:()=>{this.counting=1e3}},'Go to the end')));this.focus();
  }
  verdict(){
    const e=this.e,near=Math.abs(e.votes-e.against)<13;this.counting=null;this.feel(e.won?'laugh':'murmur');this.look('jury');
    this.say('The herald',(e.won?'“'+e.votes+' for Lykos. '+e.against+' for Timokles.”':'“'+e.against+' for Timokles. '+e.votes+' for Lykos.”')+(near?' Somebody says a number under his breath, and it is a small one.':''));
    this.row([['Step down from the stone',()=>this.finish(1,e),true]]);
  }
  update(dt){
    dt=Math.min(.05,dt);this.t+=dt;if(this.closing){this.steps?.update(dt);if(this.walks&&!this.steps.busy){this.walks=false;this.lens?.back(.7);this.wait=.75}this.lens?.update(dt);if(this.walks)return;if((this.wait-=dt)<=0&&!this.ended){this.ended=true;this.end(...this.score)}return}
    if(this.thinking&&!this.calm)this.g.drip(dt*.34);
    if(this.counting!==null&&this.counting!==undefined){this.counting+=dt/(this.still?.1:7);const u=Math.min(1,this.counting),n=Math.floor(201*u);if(n!==this.shown){this.shown=n;const a=Math.round(this.e.votes*u);this.pebbles[0].textContent=a;this.pebbles[1].textContent=n-a;if(n%3===0)pebble(this.life.host.audio,n%2>0)}if(u>=1)this.verdict()}
    // While he steps up there is nothing to read.
    if(this.steps){this.steps.update(dt);const b=this.steps.busy;if(b!==this.stepping){this.stepping=b;this.el.classList.toggle('steps',b)}}
    this.lens?.update(dt);this.draw(dt);
  }
  draw(dt){
    const ratio=Math.min(2,globalThis.devicePixelRatio??1),fit=c=>{const w=c.clientWidth,h=c.clientHeight,x=c.getContext?.('2d');if(!x||!w)return null;if(c.width!==Math.round(w*ratio)||c.height!==Math.round(h*ratio)){c.width=Math.round(w*ratio);c.height=Math.round(h*ratio)}x.setTransform(ratio,0,0,ratio,0,0);x.clearRect(0,0,w,h);return [x,w,h]};
    if(this.jury){
      const hearing=this.g.phase==='hear',goal=hearing?1-this.g.i/this.data.claims.length:Math.max(0,this.g.water)/this.data.water;this.level+=(goal-this.level)*(1-Math.exp(-dt*2.4));if(goal>this.level+.4)this.level=goal;
      const runs=(hearing||this.thinking&&!this.calm||Math.abs(goal-this.level)>.01)&&this.stopped<=0;if(this.stopped>0)this.stopped-=dt;
      const text=hearing?'His water':this.stopped>0?'The water stands':goal<.02?'Empty':goal<.3?'Little left':goal<.6?'Half':'Your water';if(this.jarText.textContent!==text)this.jarText.textContent=text;
      const f=fit(this.jar);if(f)drawJar(...f,this.level,runs&&!this.still,this.t);
    }
    if(this.yard){const f=fit(this.yard);if(f)drawYard(...f,this)}
  }
  key(e){
    if(e.code==='Escape'){e.preventDefault();return this.leave()}
    const all=[...this.el.querySelectorAll('button:not([disabled])')],i=all.indexOf(document.activeElement),step=n=>{e.preventDefault();const low=[...this.body.querySelectorAll('button:not([disabled])')],k=low.indexOf(document.activeElement);(low[(k+n+low.length)%low.length]??low[0])?.focus();this.life.host.sound?.('next')};
    if(['ArrowDown','ArrowRight','KeyS','KeyD'].includes(e.code))return step(1);if(['ArrowUp','ArrowLeft','KeyW','KeyA'].includes(e.code))return step(-1);
    if(e.code==='Tab'){e.preventDefault();return all[(i+(e.shiftKey?-1:1)+all.length)%all.length]?.focus()}
    if(['Enter','Space','KeyE'].includes(e.code)){e.preventDefault();if(e.repeat)return;(i>=0?all[i]:this.body.querySelector('button:not([disabled])'))?.click()}
    if(e.code==='KeyT'&&this.g.phase==='hear')[...this.body.querySelectorAll('button')].find(b=>/knot/.test(b.textContent)&&!b.disabled)?.click();
  }
  pad(act,way){if(act==='close_modal')return this.leave();if(act==='map_confirm')return document.activeElement?.click?.();const d={up:-1,left:-1,down:1,right:1}[way]??{map_prev:-1,map_next:1}[act];if(d)this.key({code:d>0?'ArrowDown':'ArrowUp',preventDefault(){}})}
}
// Two clay jars, the upper with a spout at the foot, as found in the Agora.
// Cut open, so that one sees the water.
export function drawJar(c,w,h,level,runs,t){
  const J=h*.40,x=w*.46;openJar(c,x,h*.45,J,'bucket',level,{k:SILVER,c:'#4d8088',wet:true,wall:J*.15});openJar(c,x,h*.985,J,'bucket',1-level,{k:SILVER,c:'#4d8088',wet:true,wall:J*.15});
  pole(c,[x+J*.30,h*.425],[x+J*.52,h*.435],J*.10,J*.08,SILVER,C.bronze,1);if(runs)pen(c,[[x+J*.53,h*.437],[x+J*.60,h*.47],[x+J*.40+Math.sin(t*21)*.6,h*.62]],2.6,'#cfe6e4',.9,.6);
}
// Without a city: three benches of men on black, in the three states; or the
// one man with his harp.
function drawYard(c,w,h,p){
  const k=SILVER,m=p.still?0:p.t;ground(c,0,0,w,h);
  if(!p.jury){const H=Math.min(h*.74,w*.9),y=h*.72,x=w*.5;stool(c,x-H*.02,y,H*.26,H*.26);figure(c,x,y,H,'sit',{dress:'cloak',head:'man',wears:'wreath',hem:true,sings:p.mood==='laugh',handN:'open',handF:'open',reach:{near:[x+H*.20,y-H*.50],far:[x+H*.27,y-H*.54]},between:harp});pen(c,[[0,y+2],[w*.5,y+2],[w,y+2]],2.4,C.silver,1,1);branch(c,0,y+7,w,20,k);return}
  const H=Math.min(h*.31,w*.44),step=H*.40,n=Math.ceil(w/step/2)+1;
  for(let r=0;r<3;r++){const y=h*(.375+.135*r);c.fillStyle=C.ink;c.fillRect(0,y-H*.26,w,H*.26+4);
    for(let q=0;q<n;q++)for(const side of [-1,1]){const i=(r*17+q*5+(side>0?3:0))%11,x=w/2+side*(q+.5+(r%2?.22:-.12))*step,a=grain(i),b=grain(i,2),odd=(q+r)%2,talk=p.mood==='murmur',laugh=p.mood==='laugh';
      const dir=talk&&odd?side:-side,dy=laugh?-Math.abs(Math.sin(m*7+a*6+q))*H*.05:Math.sin(m*.8+a*6)*H*.004;
      figure(c,x,y+dy,H,laugh&&b<.4?'slump':'sit',{dir,dress:'cloak',head:b<.3?'old':b<.42?'youth':'man',cloth:i%4===1?C.deep:i%5===2?'#b4bfb8':C.cloth,look:talk?.12*(odd?1:-1):0,sings:laugh||talk&&odd===1,shut:laugh&&b>.6})}
    c.fillStyle=C.silver;c.fillRect(0,y+1,w,2.4);c.fillStyle='#4a5645';c.fillRect(0,y+4,w,H*.035)}
  branch(c,0,h*(.645)+H*.05,w,20,k);
}
const harp=Object.assign((g,J)=>{const x=(J.hn[0]+J.hf[0])/2+1,y=J.hn[1]+10,L=[];strap(g,[[x-6,y-2],[x-9,y-14],[x-7,y-26],[x-10,y-34]],1.7,C.pale,C.ink,.7);strap(g,[[x+6,y-2],[x+9,y-14],[x+7,y-26],[x+10,y-34]],1.7,C.pale,C.ink,.7);strap(g,[[x-11,y-30],[x+11,y-30]],1.7,C.pale,C.ink,.7);for(let i=-3;i<4;i++)L.push([[[x+i*1.1,y+2],[x+i*1.5,y-30]],.5,1,1]);strokes(g,L,C.pale);shape(g,[[x-8,y-1],[x-7,y+7],[x,y+10],[x+7,y+7],[x+8,y-1],[x,y-3]],C.bronze,C.ink,.9);strokes(g,[[[[x-5,y+4],[x,y+6],[x+5,y+4]],.8],[[[x,y-1],[x,y+9]],.8]],C.ink)},{still:true});
