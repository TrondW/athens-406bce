// Two thumbs: the left half of the screen walks, the right half looks. The
// stick appears under the thumb, wherever that is. Two fingers on the right
// bring the lens nearer or further. Buttons appear only when they have a use.
import {h} from './experience.js';
import {attachControls,keyName} from '../game/hero-controls.js';
import {on} from '../game/bus.js';
import {thumb} from './thumb.js';
import {others} from '../life/hud/choose.js';
const RADIUS=58;
export class TouchControls{
  constructor(xp){
    this.xp=xp;this.on=false;this.move=null;this.look=null;this.pinch=null;
    attachControls(xp);
    const w=xp.walker;
    this.base=h('div.stick',{hidden:true,'aria-hidden':'true'},this.knob=h('i'));
    const act=(name,label,fn)=>{const b=h('button.'+name,{'aria-label':label},label);thumb(b,fn);return b};
    // What can be done here is the prompt itself (moments.js), which joins these buttons.
    this.about=act('about','Look about',()=>xp.about.toggle());
    this.jump=act('jump','Jump',()=>{w._jumpBufferTimer=.13});
    this.else=act('else','What else',()=>xp.moments.choose());this.else.hidden=true;
    this.ask=act('ask','Ask the way',()=>{xp.coach?.did('ask');xp.about.toggle();xp.game?.ask()});this.ask.hidden=true;
    this.view=act('view','His eyes',()=>w.toggleThirdPerson());
    this.pad=h('div.touch-pad',{hidden:true},this.view,this.ask,this.about,this.jump,this.else);
    xp.root.append(this.base,this.pad);
    const dom=xp.engine.renderer.domElement;dom.style.touchAction='none';
    const quiet=()=>!w.active||w.isModalOpen?.();
    dom.addEventListener('touchstart',e=>{
      this.enable();e.preventDefault();
      if(quiet())return;
      for(const t of e.changedTouches){
        const at={id:t.identifier,x:t.clientX,y:t.clientY};
        if((this.one()||t.clientX<innerWidth*.45)&&!this.move){
          this.move=at;this.base.hidden=false;this.base.style.transform=`translate(${t.clientX}px,${t.clientY}px)`;this.knob.style.transform='';
        }else if(!this.look)this.look=at;
        else if(!this.pinch){this.pinch=at;this.span=Math.hypot(at.x-this.look.x,at.y-this.look.y)}
      }
    },{passive:false});
    dom.addEventListener('touchmove',e=>{
      e.preventDefault();
      for(const t of e.changedTouches){
        if(t.identifier===this.move?.id){
          const dx=t.clientX-this.move.x,dy=t.clientY-this.move.y,d=Math.hypot(dx,dy)||1,k=Math.min(1,d/RADIUS),dead=Math.max(0,(k-.12)/.88);
          if(quiet())continue;
          // One thumb: across turns him, up and down walks.
          const run=d>RADIUS*1.75;
          if(this.one()){this.turn=dx/d*dead;const y=dy/d*dead;w.touchMove=Math.abs(y)>.05?{x:0,y,mag:Math.abs(y),run}:null}
          else w.touchMove={x:dx/d*dead,y:dy/d*dead,mag:dead,run};
          this.knob.style.transform=`translate(${dx/d*Math.min(d,RADIUS)}px,${dy/d*Math.min(d,RADIUS)}px)`;
          this.base.classList.toggle('run',run);
        }else if(t.identifier===this.look?.id||t.identifier===this.pinch?.id){
          const mine=t.identifier===this.look?.id?this.look:this.pinch;
          if(!this.pinch&&!quiet()){
            const k=.0046*xp.settings.look*(560/Math.max(480,Math.min(innerWidth,innerHeight*1.4)));
            w.yaw-=(t.clientX-mine.x)*k;w.pitch=Math.max(-1.25,Math.min(1.18,w.pitch-(t.clientY-mine.y)*k*(xp.settings.invertY?-1:1)));w._recenterTargetYaw=null;
          }
          mine.x=t.clientX;mine.y=t.clientY;
          if(this.pinch&&this.look&&!quiet()){
            const span=Math.hypot(this.pinch.x-this.look.x,this.pinch.y-this.look.y);w._adjustCameraZoom((this.span-span)*.011);this.span=span;
          }
        }
      }
    },{passive:false});
    const end=e=>{for(const t of e.changedTouches){
      if(t.identifier===this.move?.id)this.release();
      if(t.identifier===this.pinch?.id)this.pinch=null;
      else if(t.identifier===this.look?.id){this.look=this.pinch;this.pinch=null}
    }};
    dom.addEventListener('touchend',end);dom.addEventListener('touchcancel',end);
    // A call or another window takes the fingers away without telling.
    addEventListener('blur',()=>this.release());
    on('notice',({text})=>xp.toast(text,5));
    if(globalThis.matchMedia?.('(pointer: coarse)').matches)this.enable();
  }
  enable(){if(this.on)return;this.on=true;this.xp.walker._setInputDevice('touch');document.body.classList.add('touch')}
  one(){return this.xp.settings.hand!=='both'}
  release(){this.move=null;this.turn=0;this.base.hidden=true;this.base.classList.remove('run');this.xp.walker.touchMove=null}
  update(dt=0){
    const x=this.xp,w=x.walker;
    if(this.turn&&this.move&&w.active&&!w.isModalOpen?.()){w.yaw-=this.turn*1.9*x.settings.look*dt;w._recenterTargetYaw=null}
    // Whichever way the visit began, the first free frame is behind Lykos.
    if(x.visiting&&!w._given&&!w.guided&&w.active)w.startView();
    const busy=x.modal||x.map.isOpen||x.story.open;
    if(!this.on)return;
    if(busy&&this.move)this.release();
    this.pad.hidden=busy||!w.active;
    if(this.pad.hidden)return;
    // The page is touched only when a word changes.
    const say=(b,t)=>{if(b.word===t)return;b.word=b.textContent=t;b.setAttribute('aria-label',t)};
    say(this.jump,w.hero?.kind==='horse'?'Get down':'Jump');
    // In a small room the view is in his eyes already, and the same button shows him.
    say(this.view,w.thirdPerson&&(w.hero?.seen??true)?'His eyes':'See Lykos');
    // He looks about him, and may ask what he does not see.
    const g=x.game,may=!!x.about?.on&&!!g?.on&&!!g.quests.tracked;if(this.ask.hidden===may)this.ask.hidden=!may;if(may)say(this.ask,g._boy&&!g._inside?'Ask Mikon':'Ask the way');
    // Several things within reach, and the button can only mean one: the rest have their own.
    if((this.lookIn=(this.lookIn??0)-dt)>0)return;this.lookIn=.2;
    const m=x.moments,n=m.near,none=!n||!!n.more?.length||!others(n,m.chooser.within).length;
    if(this.else.hidden!==none)this.else.hidden=none;
  }
}
