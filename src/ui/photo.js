// Photo mode. The city keeps moving; the visitor steps out of the body and
// can go a short way with the camera, then save the picture as a file.
import * as THREE from 'three/webgpu';
import {h,partOfDay} from './experience.js';
import {lookAway} from '../game/hero-fade.js';
const REACH=32,clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const shapes=[['Screen',0],['3 : 2',3/2],['16 : 9',16/9],['Square',1],['4 : 5',4/5]];

export class PhotoMode{
  constructor(xp){
    this.xp=xp;this.held=new Set();this.eye=new THREE.Vector3();this.speed=new THREE.Vector3();this.shape=0;
    this.el=h('section.photo',{hidden:true,'aria-label':'Photograph'});
    this.frame=h('div.photo-frame',{hidden:true,'aria-hidden':'true'});
    this.flash=h('div.photo-flash',{hidden:true,'aria-hidden':'true'});
    xp.root.append(this.frame,this.el,this.flash);
    const dom=xp.engine.renderer.domElement;
    addEventListener('keyup',e=>this.held.delete(e.code));
    addEventListener('blur',()=>this.held.clear());
    let last=null;
    dom.addEventListener('pointerdown',e=>{if(xp.mode==='photo'){last=[e.clientX,e.clientY];dom.setPointerCapture?.(e.pointerId)}});
    dom.addEventListener('pointerup',()=>{last=null});
    dom.addEventListener('pointermove',e=>{
      if(!last||xp.mode!=='photo')return;
      const k=.0023*this.fov/56*xp.settings.look*(xp.settings.invertY?-1:1);
      this.yaw-=(e.clientX-last[0])*Math.abs(k);this.pitch=clamp(this.pitch-(e.clientY-last[1])*k,-1.45,1.45);last=[e.clientX,e.clientY];
    });
    dom.addEventListener('wheel',e=>{if(xp.mode!=='photo')return;e.preventDefault();this.lens(this.fov*(1+clamp(e.deltaY*.0011,-.12,.12)))},{passive:false});
  }
  open(){
    const x=this.xp,w=x.walker;if(x.modal||!w.active)return;
    w.suspendInput();x.closeLabel();x.mode='photo';lookAway(true);
    this.home=w.worldPos.clone();
    const o=x.engine.floatingOrigin,c=x.engine.camera,[u,v]=o.localToWorldXZ(c.position.x,c.position.z);
    this.eye.set(u,c.position.y,v);this.speed.set(0,0,0);this.yaw=w.yaw;this.pitch=w.pitch;this.fov=c.fov;this.roll=0;
    const range=(name,min,max,step,value,set)=>{const i=h('input',{type:'range',min:String(min),max:String(max),step:String(step),'aria-label':name});i.value=value;i.oninput=()=>set(+i.value);return h('label',null,name,i)};
    this.lensInput=range('Lens',12,85,.5,this.fov,v=>{this.fov=v});
    const hour=range('Light',0,24,.05,x.getHour(),v=>{x.hourGoal=null;x.setTime(v);hour.lastChild.title=partOfDay(v)});
    const tilt=range('Tilt',-20,20,.5,0,v=>{this.roll=v*Math.PI/180});
    const shape=h('button',{onclick:()=>{this.shape=(this.shape+1)%shapes.length;shape.textContent='Frame: '+shapes[this.shape][0];this._layout()}},'Frame: '+shapes[this.shape][0]);
    this.el.replaceChildren(this.lensInput,hour,tilt,shape,
      h('button.primary',{onclick:()=>this.shoot()},'Take the picture'),
      h('button',{onclick:()=>this.close()},'Back to the walk'),
      h('p',null,x.touch.on?'Slide to look.':'W A S D to move, Q and E for height, drag to look, wheel for the lens, Enter to take it.'));
    this.el.hidden=false;document.body.classList.add('taking-photo');this._layout();
  }
  close(){
    const x=this.xp;if(x.mode!=='photo')return;
    x.mode=null;lookAway();this.held.clear();this.el.hidden=this.frame.hidden=true;document.body.classList.remove('taking-photo');
    const c=x.engine.camera;c.fov=x.walker.baseFov;c.updateProjectionMatrix();document.activeElement?.blur?.();
  }
  lens(v){this.fov=clamp(v,12,85);this.lensInput.lastChild.value=this.fov}
  _box(){
    const W=innerWidth,H=innerHeight,s=shapes[this.shape][1];if(!s)return [0,0,W,H];
    const w=Math.min(W,H*s),k=w/s;return [(W-w)/2,(H-k)/2,w,k];
  }
  _layout(){const [x,y,w,k]=this._box();this.frame.hidden=!shapes[this.shape][1];Object.assign(this.frame.style,{left:x+'px',top:y+'px',width:w+'px',height:k+'px'})}
  update(dt){
    const x=this.xp,k=this.held,on=c=>k.has(c)?1:0,p=this.padMove??{x:0,y:0};
    const f=on('KeyW')-on('KeyS')-p.y,s=on('KeyD')-on('KeyA')+p.x,u=on('KeyE')-on('KeyQ'),fast=k.has('ShiftLeft')?6:2.2;
    this.yaw+=(on('ArrowLeft')-on('ArrowRight'))*dt*this.fov/50;this.pitch=clamp(this.pitch+(on('ArrowUp')-on('ArrowDown'))*dt*this.fov/60,-1.45,1.45);
    const sy=Math.sin(this.yaw),cy=Math.cos(this.yaw),cp=Math.cos(this.pitch),sp=Math.sin(this.pitch);
    const want=x._v.set(-sy*cp*f+cy*s,sp*f+u,-cy*cp*f-sy*s).multiplyScalar(fast);
    this.speed.lerp(want,1-Math.exp(-dt*7));
    const e=this.eye;e.addScaledVector(this.speed,dt);
    // Stay out of walls and the ground, and within reach of where we stood.
    const r=x.collision.resolveCapsule(e.x,e.z,e.y-.3,.28,.6,null);e.x=r.x;e.z=r.z;
    const away=e.clone().sub(this.home);if(away.length()>REACH)e.copy(this.home).add(away.setLength(REACH));
    e.y=Math.max(e.y,x.walker._groundYAt(e.x,e.z)+.22);
    const c=x.engine.camera,[a,b]=x.engine.floatingOrigin.worldToLocalXZ(e.x,e.z);
    c.position.set(a,e.y,b);c.rotation.set(0,0,0);c.rotation.order='YXZ';c.rotation.set(this.pitch,this.yaw,this.roll);
    if(x.walker.thirdPerson&&x.walker.hero?.body)x.walker.hero.body.root.visible=true;
    if(c.fov!==this.fov){c.fov=this.fov;c.updateProjectionMatrix()}
  }
  key(e){
    const c=e.code;
    if(c==='Escape'||c==='KeyK'&&!e.repeat)this.close();
    else if(c==='Enter'&&!e.repeat)this.shoot();
    else if(c==='F2'){this.el.hidden=!this.el.hidden}
    else this.held.add(c);
    e.preventDefault();return true;
  }
  pad(act){if(act==='map_confirm')this.shoot();else if(act==='close_modal'||act==='map'||act==='menu')this.close();return true}
  shoot(){this.want=true}
  // The drawing buffer is only readable straight after the frame is drawn.
  afterRender(){
    if(!this.want)return;this.want=false;
    const src=this.xp.engine.renderer.domElement,k=src.width/innerWidth,[x,y,w,hh]=this._box();
    const out=document.createElement('canvas');out.width=Math.round(w*k);out.height=Math.round(hh*k);
    out.getContext('2d').drawImage(src,x*k,y*k,w*k,hh*k,0,0,out.width,out.height);
    this.last=[out.width,out.height];
    this.flash.hidden=false;setTimeout(()=>{this.flash.hidden=true},260);
    const near=this.xp.nearest(260),n=new Date(),stamp=n.toISOString().slice(0,19).replace(/[T:]/g,'-');
    out.toBlob(blob=>{
      if(!blob){this.xp.toast('The picture could not be saved. Try again.');return}
      const url=URL.createObjectURL(blob),a=h('a',{href:url,download:'athens-406-bce-'+(near?near.id+'-':'')+stamp+'.png'});
      a.click();setTimeout(()=>URL.revokeObjectURL(url),20000);
      this.xp.toast('Picture saved to your downloads, '+out.width+' × '+out.height);
    },'image/png');
  }
}
