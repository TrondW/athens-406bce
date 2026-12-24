// Two thumbs: the left half of the screen walks, the right half looks. The
// stick appears under the thumb, wherever that is. Two fingers on the right
// bring the lens nearer or further. Buttons appear only when they have a use.
import {h} from './experience.js';
import {attachControls,keyName} from '../game/hero-controls.js';
import {on} from '../game/bus.js';
const RADIUS=58;
export class TouchControls{
  constructor(xp){
    this.xp=xp;this.on=false;this.move=null;this.look=null;this.pinch=null;
    attachControls(xp);
    const w=xp.walker;
    this.base=h('div.stick',{hidden:true,'aria-hidden':'true'},this.knob=h('i'));
    const act=(name,label,fn)=>h('button.'+name,{'aria-label':label,onclick:fn},label);
    this.act=act('act','Open',()=>w.interact());
    this.read=act('read','Label',()=>xp.readLabel());
    this.jump=act('jump','Jump',()=>{w._jumpBufferTimer=.13});
    this.view=act('view','His eyes',()=>w.toggleThirdPerson());
    this.pad=h('div.touch-pad',{hidden:true},this.view,this.read,this.act,this.jump);
    xp.root.append(this.base,this.pad);
    const dom=xp.engine.renderer.domElement;dom.style.touchAction='none';
    const quiet=()=>!w.active||w.isModalOpen?.();
    dom.addEventListener('touchstart',e=>{
      this.enable();e.preventDefault();
      if(quiet())return;
      for(const t of e.changedTouches){
        const at={id:t.identifier,x:t.clientX,y:t.clientY};
        if(t.clientX<innerWidth*.45&&!this.move){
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
          w.touchMove={x:dx/d*dead,y:dy/d*dead,mag:dead,run:d>RADIUS*1.75};
          this.knob.style.transform=`translate(${dx/d*Math.min(d,RADIUS)}px,${dy/d*Math.min(d,RADIUS)}px)`;
          this.base.classList.toggle('run',w.touchMove.run);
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
  /** What E would do with the horse, for keys and gamepad. On glass the button says it. */
  _offer(busy){
    const w=this.xp.walker,offer=w.hero?.offer??null,dev=w.activeInputDevice;
    // While he is led, the words are gone after a few seconds. The key goes on working.
    if(offer!==this.offered){this.offered=offer;this.offeredAt=this.xp.t}
    const text=busy||this.on||!w.active||/^Let .* stand$/.test(offer??'')&&this.xp.t-this.offeredAt>5?null:offer;if(text===this.said&&dev===this.saidOn)return;
    this.said=text;this.saidOn=dev;this.hint??=this.xp.root.appendChild(h('p.hero-offer',{role:'status'}));this.hint.hidden=!text;if(text)this.hint.replaceChildren(h('kbd',null,dev==='gamepad'?keyName('X'):keyName('E')),' '+text);
  }
  enable(){if(this.on)return;this.on=true;this.xp.walker._setInputDevice('touch');document.body.classList.add('touch')}
  release(){this.move=null;this.base.hidden=true;this.base.classList.remove('run');this.xp.walker.touchMove=null}
  update(){
    const x=this.xp,w=x.walker;
    // Whichever way the visit began, the first free frame is behind Lykos.
    if(x.visiting&&!w._given&&!w.guided&&w.active)w.startView();
    const busy=x.modal||x.map.isOpen||x.story.open;this._offer(busy);
    if(!this.on)return;
    if(busy&&this.move)this.release();
    this.pad.hidden=busy||!w.active;
    if(this.pad.hidden)return;
    const t=x.t-(this.at??-1)>.2?(this.at=x.t,this.target=w.getLookTarget()):this.target,offer=w.hero?.offer;
    this.act.hidden=!(offer||t?.kind==='door'&&t.dist<4.5);
    if(!this.act.hidden)this.act.textContent=offer??(t.isOpen?'Close':'Open');
    this.read.hidden=!(x.near||t?.kind==='landmark'&&x.labelFor(t));
    this.jump.textContent=w.hero?.kind==='horse'?'Get down':'Jump';
    this.view.textContent=w.thirdPerson?'His eyes':'See Lykos';
  }
}
