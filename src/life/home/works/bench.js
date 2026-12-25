// What the building works have in common: a drawn close-up over the city, one
// line of instruction, keys, gamepad and fingers. A work gives draw(c,w,h,t),
// step(dt), and hears press(name,down) with left, right, up, down and act.
// Every press is let go again when the work ends or the window loses it.
import {PadHeld,keycap,forPad} from '../../inputs.js';
const names={ArrowLeft:'left',KeyA:'left',ArrowRight:'right',KeyD:'right',ArrowUp:'up',KeyW:'up',ArrowDown:'down',KeyS:'down',Space:'act',Enter:'act',KeyE:'act'};
export class Bench{
  constructor(life,opts,end,{title,how,touch,pad,buttons=[]}){
    Object.assign(this,{life,opts,end,t:0,down:new Set(),done:false,calm:!!life.host.settings?.calm,still:!!life.host.still?.()});
    const h=life.host.h,device=life.host.device?.();this.line=h('p',{'aria-live':'polite'},device==='touch'?touch:device==='gamepad'?pad??forPad(how):how);this.canvas=h('canvas',{'aria-label':title});
    const held=([name,text,main])=>{const up=()=>this.let(name);return h('button'+(main?'.do':''),{onpointerdown:e=>{e.preventDefault?.();this.hit(name)},onpointerup:up,onpointerleave:up,onpointercancel:up},text)};
    this.el=h('section.hand',{role:'dialog','aria-modal':'true','aria-label':title},h('header',null,h('h2',null,title),this.line,h('button',{onclick:()=>this.finish(null)},keycap(life.host,'Esc'),'Leave')),this.canvas,h('footer',null,...buttons.map(held)));
    this.held=new PadHeld();this.padDown=n=>{if(n!=='alt')this.padHit(n)};this.padUp=n=>this.let(n);
    this.up=e=>{const n=names[e.code];if(n)this.let(n)};this.lost=()=>{for(const n of [...this.down])this.let(n)};
  }
  begin(){this.life.host.root.append(this.el);globalThis.addEventListener?.('keyup',this.up);globalThis.addEventListener?.('blur',this.lost);this.ctx=this.canvas.getContext?.('2d')??null;this.listen?.()}
  gone(){this.lost();globalThis.removeEventListener?.('keyup',this.up);globalThis.removeEventListener?.('blur',this.lost);this.el.remove()}
  hit(n){if(this.done||this.down.has(n))return;this.down.add(n);this.press?.(n,true)}
  let(n){if(!this.down.delete(n)||this.done)return;this.press?.(n,false)}
  key(e){if(e.code==='Escape'){e.preventDefault();return this.finish(null)}const n=names[e.code];if(!n)return;e.preventDefault();if(!e.repeat)this.hit(n)}
  // The gamepad is read here in every frame, so that its buttons can be held
  // (inputs.js). Without that a press counts as a short touch.
  padHit(n){this.hit(n)}
  pad(act,way){if(act==='close_modal')return this.finish(null);if(this.held.polled)return;const n=act==='map_confirm'?'act':way??{map_prev:'left',map_next:'right'}[act];if(!n)return;this.let(n);this.hit(n);this.tapped=n;this.tap=.22}
  say(text){if(this.line.textContent!==text)this.line.textContent=text}
  update(dt){
    dt=Math.min(.05,dt);this.t+=dt;if(this.life.host.device?.()==='gamepad')this.held.read(this.padDown,this.padUp);if(this.tap>0&&(this.tap-=dt)<=0)this.let(this.tapped);
    if(!this.done)this.step?.(dt);else if((this.wait-=dt)<=0){this.wait=1e9;this.end(this.score)}
    const c=this.ctx;if(!c)return;const r=Math.min(2,globalThis.devicePixelRatio??1),w=this.canvas.clientWidth,h=this.canvas.clientHeight;
    if(this.canvas.width!==Math.round(w*r)||this.canvas.height!==Math.round(h*r)){this.canvas.width=Math.round(w*r);this.canvas.height=Math.round(h*r)}
    c.setTransform(r,0,0,r,0,0);this.draw(c,w,h);
  }
  /** score 0..1, or null if he gave up. The finished work stays in view for a moment. */
  finish(score,text){if(this.done)return;this.lost();if(score===null){this.done=true;this.wait=1e9;return this.end(null)}this.done=true;this.score=Math.max(0,Math.min(1,score));this.wait=text?1.8:.1;if(text)this.say(text);this.life.host.sound?.('note')}
}
/** A number that is always the same for the same place: for the grain of drawn things. */
export const grain=(i,k=1)=>{const x=Math.sin(i*127.1+k*311.7)*43758.5453;return x-Math.floor(x)};
export function box(c,x,y,w,h,fill,edge='#4c574a3d',r=3){c.beginPath();c.roundRect(x,y,w,h,r);c.fillStyle=fill;c.fill();c.strokeStyle=edge;c.lineWidth=1.2;c.stroke()}
