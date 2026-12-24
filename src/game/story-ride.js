// Up to the city on an ox cart that has carried meal down to the ships. Three
// short stretches of the road between the Long Walls, with the dark between
// them. The passenger can look about. The cart is a copy of one of the carts
// that already work the roads; the tubs are ours.
import * as THREE from 'three/webgpu';
import {ANCIENT_ROADS} from '../city/athens_master_plan.js';
import {cartPath,cartPose,seatMovingCart} from '../living/cart-motion.js';
import {kit,lathe,cylinder,boxC} from '../world/port-kit.js';
import {Script} from './talk-script.js';
import {people as names,scenes} from './story-text.js';
import {emit} from './bus.js';

// A cooper's tub for barley meal: staves, two hoops of twisted withy.
function tubs(){
  return kit(({timber,fittings})=>{
    for(const [x,z,k] of [[-.30,-.62,1],[.34,-.52,.92],[-.02,.02,1.06]]){
      const r=.29*k,y=.98;timber.push().translate(x,y,z);
      lathe(timber,[[.02,.03,.7],[r*.86,.03,.8],[r*.94,.0,.9],[r,.46*k,1],[r*.95,.46*k,1.1],[r*.88,.07,.6],[.02,.07,.6]],22,{});
      timber.pop();fittings.push().translate(x,y,z);
      for(const h of [.10,.36])lathe(fittings,[[r*(.94+.06*h/.46)+.002,h*k,.8],[r*(.95+.06*h/.46)+.016,h*k+.014,1],[r*(.95+.06*h/.46)+.002,h*k+.03,.8]],22,{});
      fittings.pop();
    }
    boxC(timber,0,1.0,.80,1.02,.05,.26,.01);
  });
}
export function buildCart(engine){
  let from=null;engine.worldRoot.traverse(o=>{if(!from&&/^athens-traffic:ox-cart-\d+$/.test(o.name))from=o});
  if(!from)return null;
  const g=from.clone(true);g.name='story cart';g.userData={};g.visible=true;
  for(const o of [...g.children])if(/sacks|amphorae|driver-seat/.test(o.name))g.remove(o);
  g.traverse(o=>{o.visible=true;if(o.isMesh)o.frustumCulled=true});
  for(const p of tubs()){const m=new THREE.Mesh(p.geometry,p.material);m.receiveShadow=true;m.castShadow=true;g.add(m)}
  g.userData.wheels=g.children.filter(o=>o.isMesh&&Math.abs(Math.abs(o.position.x)-.62)<.35&&Math.abs(o.position.y-.56)<.02);
  return g;
}

const stretches=[{u:.982,hour:14.4,seconds:30,look:.1},{u:.52,hour:16.2,seconds:34,look:-.25},{u:.045,hour:17.7,seconds:26,look:0}];
export class Ride{
  constructor(story,done){
    this.story=story;this.done=done;this.t=0;this.i=-1;this.yaw=0;this.pitch=-.05;this.seen=0;
    const xp=story.xp,w=xp.walker;
    this.pre=cartPath(ANCIENT_ROADS.find(r=>r.id==='piraeus_highway'));this.length=this.pre.total;
    this.root=buildCart(xp.engine)??new THREE.Group();xp.engine.addWorld(this.root);
    this.ground=(x,z)=>w._groundYAt(x,z);
    this.script=new Script(scenes.ride,story.state.flags);
    const talk=story.talk;talk.el.classList.add('riding');talk.el.hidden=false;talk.thing.hidden=true;talk.options.hidden=true;talk.scene=null;talk._foot();
    this.off=new AbortController();const on=(n,f)=>addEventListener(n,f,{signal:this.off.signal});
    let last=null;
    on('mousemove',e=>{if(document.pointerLockElement||e.buttons)this._look(e.movementX,e.movementY,.0022)});
    on('touchmove',e=>{const p=e.touches[0];if(last)this._look(p.clientX-last.x,p.clientY-last.y,.005);last={x:p.clientX,y:p.clientY}});
    on('touchend',()=>{last=null});
    emit('talk',{who:'carter',id:'ride',on:true});this._stretch();this._line(this.script.next());
  }
  _look(x,y,k){this.yaw=Math.max(-2.6,Math.min(2.6,this.yaw-x*k));this.pitch=Math.max(-.7,Math.min(.6,this.pitch-y*k))}
  _stretch(){
    const s=stretches[++this.i];if(!s)return this.end();
    const xp=this.story.xp;this.s=s;this.at=s.u*this.length;this.t=0;xp.setTime(s.hour);
    const p=this._pose();xp.walker.enterAt(p.x+3*p.tz,p.z-3*p.tx,Math.atan2(-p.tx,-p.tz),0);
    xp.veil.hidden=false;xp.veil.classList.remove('lift');xp.veilTime=0;xp.steady=0;
  }
  _pose(){return cartPose({pre:this.pre,u:this.at/this.length,lane:1.4,dir:-1,turn:0})}
  _line(b){
    const T=this.story.talk;this.b=b;this.lineT=0;
    if(!b){this.wait=Infinity;T.whoEl.textContent=T.lineEl.textContent='';return}
    T.whoEl.textContent=b.text?names[b.who].name:'';T.lineEl.textContent=b.text??'';T.lineEl.classList.remove('stage');if(b.text)T._again(T.box);
    this.wait=b.text?1.9+b.text.length*.052:b.pause;
  }
  update(dt){
    const xp=this.story.xp;dt=Math.min(dt,.1);
    const v=xp.veil;if(!v.hidden&&!v.classList.contains('lift'))return this._camera(0);
    this.t+=dt;this.lineT+=dt;if(this.lineT>this.wait)this._line(this.script.next());
    this.at-=2.1*dt;for(const w of this.root.userData.wheels??[])w.rotation.x+=2.1*dt/.6;
    if(this.t>this.s.seconds&&(this.i<2||!this.b))return this._stretch();
    this._camera(dt);
  }
  _camera(dt){
    const p=this._pose(),r=this.root,xp=this.story.xp;
    seatMovingCart(r,p.x,p.z,p.tx,p.tz,this.ground);r.updateMatrixWorld(true);
    // The world's own frame: the root may have been moved near the camera.
    const local=(x,y,z)=>new THREE.Vector3(x,y,z).applyMatrix4(r.matrix),bump=xp.settings.motion==='off'?0:.012*Math.sin(this.at*3.1)+.008*Math.sin(this.at*7.7);
    const eye=local(-.36,1.98+bump,.42),seat=local(.34,.62,.80),yaw=Math.atan2(p.tx,p.tz);
    const a=yaw+this.yaw+this.s.look*Math.min(1,this.t/6),c=Math.cos(this.pitch-.05);
    xp._place([eye.x,eye.y,eye.z],[eye.x+Math.sin(a)*c*10,eye.y+Math.sin(this.pitch-.05)*10,eye.z+Math.cos(a)*c*10],xp.walker.baseFov);
    const C=this.story.cast;C.place('carter-seated',{x:seat.x,y:seat.y,z:seat.z,yaw,clip:'sit',who:names.carter.who,ghost:true});
    const boy=local(-.12,.98,-.62);C.stay?.('mikon');C.place('mikon',{x:boy.x,y:boy.y,z:boy.z,yaw:yaw+.5,clip:'squat',who:names.mikon.who,ghost:true});
    const w=xp.walker;w.worldPos.set(eye.x,eye.y,eye.z);
  }
  key(e){
    if(e.repeat)return;
    if(e.code==='Escape')return this.end();
    if(e.code==='ArrowLeft'||e.code==='KeyA')this._look(-90,0,.0022);
    else if(e.code==='ArrowRight'||e.code==='KeyD')this._look(90,0,.0022);
    else if(['KeyE','Space','Enter'].includes(e.code)&&this.b?.text)this._line(this.script.next());
  }
  pad(act){if(act==='close_modal')this.end();else if(act==='map_confirm')this._line(this.script.next());else if(act==='map_next')this._look(90,0,.0022);else if(act==='map_prev')this._look(-90,0,.0022)}
  end(){
    if(this.gone)return;this.gone=true;this.off.abort();
    const T=this.story.talk;T.el.classList.remove('riding');T.el.hidden=true;this.root.removeFromParent();this.story.cast.remove('carter-seated');
    emit('talk',{who:'carter',id:'ride',on:false});this.story.met('carter');this.done();this.story.cast.clip('mikon','idle');this.story._toward(17.7);
  }
}
