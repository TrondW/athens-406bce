// What all the works of the hands have in common: a picture over the city, a
// voice, a few keys, a clear beginning, and a way out that costs nothing.
//
// The picture has its own measure: x runs from -300 to 300 and y from 0 to
// 600 on every screen; a wide one shows 200 more on both sides, a tall one a
// little more above and below. A work says
//   static title, trade, how      what stands on the first card
//   setup()                       the material
//   tick(dt)                      while the hands are busy
//   paint(g)                      the picture, at any time
//   press(name)                   a key went down: up down left right act alt
//   verdict(score)                what the teacher says
// and calls this.finish(score 0..1, detail).
import {lettering,clamp} from './art.js';
import {ground,branch,tongues,floor} from '../../works-art/brush.js';
import {play,going} from './sound.js';
import {PadHeld,keycap} from '../../inputs.js';
const codes={ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',KeyE:'act',Space:'act',Enter:'act',KeyQ:'alt',KeyR:'alt',ShiftLeft:'alt'};
const kbd={up:'↑',down:'↓',left:'←',right:'→',act:'E',alt:'Q'};
export const NAMES=Object.keys(kbd);

export class Craft{
  constructor(life,opts={},done=()=>{}){
    this.life=life;this.opts=opts;this.done=done;this.t=0;this.stage='open';this.keys=new Set();this.taps=new Map();this.ptr={x:0,y:0,down:false};this.loops=[];this.level=opts.level??life.skill.level(this.constructor.skill??'clay');
    this.still=!!life.host.still?.();
    // Slower and wider, and nothing that runs out, for whoever wants it.
    this.calm=!!(life.host.settings?.calm||life.pressure!=='full');this.ease=this.calm?1.55:1;
  }
  get audio(){return this.life.host.audio}
  on(n){return this.keys.has(n)||this.taps.has(n)}
  sound(n,k){play(this.audio,n,k)}
  loop(o){const l=going(this.audio,o);this.loops.push(l);return l}

  begin(){
    const h=this.life.host.h,K=this.constructor;
    if(globalThis.document?.head&&!document.querySelector('link[data-trades]'))document.head.append(Object.assign(document.createElement('link'),{rel:'stylesheet',href:new URL('../trades.css',import.meta.url).href})),document.head.lastChild.dataset.trades='';
    this.canvas=h('canvas.craft-canvas',{'aria-label':this.opts.title??K.title,role:'img'});
    this.line=h('p.craft-say',{'aria-live':'polite'});this.foot=h('div.craft-keys');
    this.card=h('div.craft-card',null);
    this.el=h('section.craft',{role:'dialog','aria-modal':'true','aria-label':this.opts.title??K.title},
      h('header',null,h('span',null,h('small',null,this.opts.small??K.trade),h('strong',null,this.opts.title??K.title)),h('button.craft-leave',{onclick:()=>this.leave()},keycap(this.life.host,'Esc'),'Leave')),
      h('div.craft-view',null,this.canvas,this.card),h('footer',null,this.line,this.foot));
    this.life.host.root.append(this.el);
    this.setup();
    this.g=this.canvas.getContext?.('2d')??null;
    if(globalThis.addEventListener&&this.g){
      const down=e=>{const n=codes[e.code];if(n&&!e.repeat)this.keys.add(n)},up=e=>{const n=codes[e.code];if(n)this.keys.delete(n)},lost=()=>{this.keys.clear();this.ptr.down=false};
      const at=e=>{const r=this.canvas.getBoundingClientRect();this.ptr.x=((e.clientX-r.left)/r.width-.5)*this.W;this.ptr.y=(e.clientY-r.top)/r.height*this.H+this.top};
      const pd=e=>{at(e);this.ptr.down=true;this.ptr.used=true;if(this.stage==='play')this.touch?.('down');e.preventDefault()},pm=e=>{at(e);if(this.ptr.down)e.preventDefault()},pu=()=>{if(this.ptr.down&&this.stage==='play')this.touch?.('up');this.ptr.down=false};
      addEventListener('keydown',down,true);addEventListener('keyup',up,true);addEventListener('blur',lost);this.canvas.addEventListener('pointerdown',pd);addEventListener('pointermove',pm);addEventListener('pointerup',pu);addEventListener('pointercancel',pu);
      const size=()=>this.size();addEventListener('resize',size);
      this.off=()=>{removeEventListener('keydown',down,true);removeEventListener('keyup',up,true);removeEventListener('blur',lost);removeEventListener('pointermove',pm);removeEventListener('pointerup',pu);removeEventListener('pointercancel',pu);removeEventListener('resize',size)};
      this.size();
    }
    this.opening();
  }
  size(){
    const box=this.canvas.parentElement.getBoundingClientRect();if(!box.width)return;
    this.wide=box.width/box.height>1.15;const w=this.wide?1000:600,h=this.wide?600:Math.min(860,Math.max(600,600*box.height/box.width));
    const k=Math.min(box.width/w,box.height/h),d=Math.min(2,globalThis.devicePixelRatio||1);this.W=w;this.H=h;this.top=this.wide?0:-(h-600)/2;
    Object.assign(this.canvas.style,{width:w*k+'px',height:h*k+'px'});this.canvas.width=Math.round(w*k*d);this.canvas.height=Math.round(h*k*d);this.scale=k*d;this.boxed=box.width+'/'+box.height;this.fit=16/k;
  }
  // ---- the first card ----
  opening(){
    const h=this.life.host.h,K=this.constructor;this.card.hidden=false;
    this.card.replaceChildren(h('div.craft-in',null,h('h2',null,this.opts.title??K.title),h('p',null,this.opts.how??K.how),this.opts.note&&h('p.craft-note',null,this.opts.note),h('ul',null,...(K.keys??[]).map(([n,t])=>h('li',null,...[n].flat().map(x=>this.cap(x)),t))),
      h('div.craft-do',null,h('button.do',{onclick:()=>this.start()},'Begin'))));
    this.card.querySelector?.('button')?.focus?.({preventScroll:true});this.hint([]);this.say(this.opts.open??K.open??'');
  }
  start(){if(this.stage!=='open')return;this.stage='play';this.card.hidden=true;this.keys.clear();this.hint(this.constructor.keys??[]);this.sound('step');this.go?.();globalThis.document?.activeElement?.blur?.()}
  cap(n){return keycap(this.life.host,n)}
  /** The keys below the picture; on a touch screen the same things are buttons. [[name or names, words]…] */
  hint(list){
    const h=this.life.host.h,touch=this.life.host.device()==='touch';this.hints=list;
    this.foot.classList.toggle('few',list.length<3);
    // With a mouse alone each key on the line can be pressed as well.
    const hold=(b,x)=>{b.addEventListener('pointerdown',e=>{e.preventDefault();this.keys.add(x);this._press(x)});for(const v of ['pointerup','pointercancel','pointerleave'])b.addEventListener(v,()=>this.keys.delete(x));b.addEventListener('contextmenu',e=>e.preventDefault());return b};
    this.foot.replaceChildren(...list.flatMap(([n,text])=>{const names=[n].flat(),word=x=>names.length>1?text.split(/,\s*/)[names.indexOf(x)]??text:text;
      if(!touch)return [h('span.craft-key',null,...names.map(x=>hold(h('button.craft-cap',{type:'button',tabindex:-1,'aria-label':word(x)},this.cap(x)),x)),text)];
      return names.map(x=>hold(h('button.craft-hold',{type:'button'},names.length>1&&h('b',null,kbd[x]),h('span',null,word(x))),x))}));
  }
  say(text,who=null){if(text===this.said)return;this.said=text;this.saidAt=this.t;const h=this.life.host.h;who??=this.opts.who;this.line.replaceChildren(...(who&&text?[h('b',null,who+' ')]:[]),text)}
  /** Something said now and then, not over something else. */
  mutter(text,gap=4){if(this.t-(this.saidAt??-9)>gap)this.say(text)}

  // ---- every frame ----
  update(dt){
    this.dt=Math.min(dt,.1);this.t+=dt;for(const [k,t] of this.taps)t-dt<=0?this.taps.delete(k):this.taps.set(k,t-dt);
    this._stick();
    if(this.stage==='play'){ // small equal steps, so that a slow machine plays the same game as a fast one
      const n=Math.max(1,Math.ceil(this.dt*120-1e-6));for(let i=0;i<n&&this.stage==='play';i++)this.tick(this.dt/n);}else if(this.stage==='show'){this.shown+=dt;this.after?.(dt)}
    if(this.g){const b=this.canvas.parentElement.getBoundingClientRect();if(b.width+'/'+b.height!==this.boxed)this.size();const g=this.g;g.setTransform(this.scale,0,0,this.scale,this.scale*this.W/2,-this.scale*this.top);this.L=-this.W/2;this.R=this.W/2;this.B=this.top+this.H;lettering(this.fit??0);this.backdrop(g);this.paint(g)}
  }
  backdrop(g){ground(g,this.L,this.top,this.W,this.H)}
  /** The one border of a picture: a branch of olive under the feet, or tongues along the top. Says where the floor is. */
  bands(g,kind='branch'){if(kind==='tongues'){tongues(g,this.L,this.top+4,this.W,24);return this.B-12}branch(g,this.L,this.B-25,this.W,19);floor(g,this.L,this.B-32,this.W);return this.B-32}
  // The left stick and the buttons can be held, too.
  _stick(){
    if(this.life.host.device()!=='gamepad')return;const p=this.stick??=new PadHeld();
    if(!p.read(this._padDown??=n=>{this.keys.add(n);if(n!=='act'||this.stage==='play')this._press(n)},this._padUp??=n=>this.keys.delete(n)))return;
    this.ax=p.x;this.ay=p.y;this.polled=true;
  }
  /** Goes towards a value with weight, the same at any number of frames a second. */
  near(v,to,rate,dt){return to+(v-to)*Math.exp(-rate*dt)}
  _press(n){if(this.stage==='play')this.press?.(n)}
  key(e){
    if(e.code==='Escape'){e.preventDefault?.();return this.leave()}
    if(this.asking)return this._pick(e);
    const n=codes[e.code];if(!n)return;e.preventDefault?.();if(e.repeat)return;
    if(this.stage==='open'){if(n==='act')this.start();return}
    if(this.stage==='show'){if(n==='act'&&this.shown>.7)this.close();return}
    if(e.type!=='keydown')this.taps.set(n,.16);this._press(n);
  }
  pad(act,way){
    if(act==='close_modal')return this.leave();
    if(this.asking)return this._pick({code:act==='map_confirm'?'Enter':act==='map_next'?'ArrowDown':'ArrowUp',preventDefault(){}});
    const n=act==='map_confirm'?'act':way;if(!n)return;
    if(this.stage==='open'){if(n==='act')this.start();return}
    if(this.stage==='show'){if(n==='act'&&this.shown>.7)this.close();return}
    if(this.polled)return;this.taps.set(n,.16);this._press(n);
  }
  // ---- the end ----
  finish(score,detail={}){
    if(this.stage==='show')return;this.stage='show';this.shown=0;this.score=clamp(score);this.detail={score:this.score,...detail};this.keys.clear();for(const l of this.loops)l.set(0);
    this.said=null;this.say(this.verdict?.(this.score,detail)??'');this.sound(this.score>.6?'good':'end');
    const h=this.life.host.h;this.foot.replaceChildren(h('button.do',{onclick:()=>this.close()},this.cap('act'),'Done'));
  }
  close(){if(this.over)return;this.over=true;this.done(this.score??null,this.detail)}
  leave(){
    if(this.stage==='show')return this.close();if(this.asking)return this._stay();const h=this.life.host.h,was=this.stage;this.asking=was;this.stage='wait';for(const l of this.loops)l.set(0);this.keys.clear();
    this.card.hidden=false;const who=this.opts.who??'somebody else';
    this.card.replaceChildren(h('div.craft-in',null,h('h2',null,'Leave it?'),h('p',null,'Nothing is lost. '+(who==='somebody else'?'Somebody else':who)+' can finish this one with him, and it counts as an ordinary piece.'),h('div.craft-do',null,
      h('button.do',{onclick:()=>this._stay()},'Go on'),h('button.plain',{onclick:()=>{this.over=true;this.done(.5,{score:.5,helped:true})}},'Let '+who+' finish'),h('button.plain',{onclick:()=>{this.over=true;this.done(null)}},'Walk away'))));
    this.card.querySelector?.('button')?.focus?.({preventScroll:true});
  }
  _stay(){this.stage=this.asking;this.asking=null;if(this.stage==='open')this.opening();else this.card.hidden=true}
  _pick(e){const f=[...this.card.querySelectorAll('button')],i=f.indexOf(globalThis.document?.activeElement);if(e.repeat)return;
    if(['ArrowDown','ArrowRight','Tab','KeyS','KeyD'].includes(e.code)){e.preventDefault();f[(i+1)%f.length]?.focus()}else if(['ArrowUp','ArrowLeft','KeyW','KeyA'].includes(e.code)){e.preventDefault();f[(i-1+f.length)%f.length]?.focus()}
    else if(['Enter','Space','KeyE'].includes(e.code)){e.preventDefault();f[Math.max(0,i)]?.click()}}
  gone(){this.off?.();for(const l of this.loops)l.stop();this.el?.remove()}
  end(){this.gone()}
  setup(){}tick(){}paint(){}
}
