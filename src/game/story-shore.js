// Zea on the first morning: two warships coming in under oars, crews on the
// beach, and a line of women who look each man in the face and then look at
// the next. Everything here is put away when the player leaves the harbour.
import * as THREE from 'three/webgpu';
import {ship,kit,boxC} from '../world/port-kit.js';
import {buildCart} from './story-ride.js';
import {spots} from './story-acts.js';
import {people as names,asides} from './story-text.js';
const [lx,lz]=spots.line;
const line=[['women-1',lx+.6,lz+5.6],['women-2',lx+1.2,lz+3.1],['women-3',lx+.4,lz+.8],['women-4',lx+1.1,lz-3.2]];
const crews=[
  {id:'rower-1',at:[lx-3.2,lz-5.4],yaw:1.5,clip:'idle'},{id:'rower-2',at:[-6661.4,3862],yaw:.7,clip:'idle'},
  {id:'rower-3',at:[-6656,3853.5],yaw:-.6,clip:'squat'},{id:'rower-4',at:[-6661,3856.6],yaw:-1.6,clip:'idle'}];
const fleet=[ // from, to, seconds of the approach already gone
  {from:[-6790,3930],to:[-6684,3867],gone:52,pace:1.5},{from:[-6850,3985],to:[-6686,3885],gone:18,pace:1.7}];

export class Shore{
  constructor(story){
    this.story=story;this.t=0;
    const engine=story.xp.engine,cast=story.cast,root=this.root=new THREE.Group();root.name='story shore';
    const parts=ship('trireme',{crew:14,oars:true,seed:.62});
    this.ships=fleet.map(f=>{
      const g=new THREE.Group(),d=Math.hypot(f.to[0]-f.from[0],f.to[1]-f.from[1]);
      for(const p of parts){const m=new THREE.Mesh(p.geometry,p.material);m.castShadow=m.userData.castShadow=false;m.receiveShadow=true;g.add(m)}
      g.rotation.y=Math.atan2(f.to[0]-f.from[0],f.to[1]-f.from[1]);root.add(g);return {...f,g,d,s:Math.min(d*.8,f.gone*f.pace)};
    });
    // Net racks and a spar, to run round or jump over.
    for(const p of kit(({timber,canvas})=>{
      const net=(x,z,a)=>{timber.push().translate(x,cast.ground(x,z),z).rotateY(a);for(const u of [-1.5,0,1.5])boxC(timber,u,.55,0,.07,1.2,.07,.01);boxC(timber,0,1.1,0,3.3,.06,.06,.01);timber.pop();
        canvas.push().translate(x,cast.ground(x,z),z).rotateY(a);for(let i=0;i<7;i++)boxC(canvas,-1.32+i*.44,.80-.05*Math.sin(i*2),.02+.02*(i%2),.36,.56,.035,.01);canvas.pop()};
      net(-6640.5,3860.5,.5);net(-6643.5,3870.5,-.3);
      timber.push().translate(-6641.5,cast.ground(-6641.5,3865.5)+.16,3865.5).rotateY(.25);boxC(timber,0,0,0,4.6,.24,.24,.04);timber.pop();
    })){const m=new THREE.Mesh(p.geometry,p.material);m.receiveShadow=true;m.castShadow=m.userData.castShadow=true;root.add(m)}
    this.cart=buildCart(engine);
    if(this.cart){const [x,z]=[spots.carter[0]+2.6,spots.carter[1]-1.4];this.cart.position.set(x,cast.ground(x,z),z);this.cart.rotation.y=1.9;root.add(this.cart)}
    engine.addWorld(root);
    for(const c of crews)cast.place(c.id,{x:c.at[0],z:c.at[1],yaw:c.yaw,clip:c.clip,who:names[c.id].who});
    for(const [id,x,z] of line)cast.place(id,{x,z,yaw:-1.55+.25*Math.sin(z*3),clip:'idle',who:names[id].who});
    this.looks=new Map(line.map(([id],i)=>[id,{on:-1,done:false,then:crews[i].id}]));
  }
  update(dt){
    this.t+=dt;const story=this.story,cast=story.cast,w=story.xp.walker.worldPos;
    if(story.quests.done('ashore')||Math.hypot(w.x-spots.shore[0],w.z-spots.shore[1])>420)return this.stop();
    for(const s of this.ships){
      const left=s.d-s.s;s.s+=Math.min(1,left/22)*s.pace*dt;const k=s.s/s.d,x=s.from[0]+(s.to[0]-s.from[0])*k,z=s.from[1]+(s.to[1]-s.from[1])*k;
      s.g.position.set(x,.02+.05*Math.sin(this.t*.7+x),z);s.g.rotation.z=.012*Math.sin(this.t*.6+z);
    }
    // A face, a second and a half, and then the next man. Nobody looks twice.
    for(const [id,l] of this.looks){
      const h=cast.head(id),d=Math.hypot(h.x-w.x,h.z-w.z);
      if(!l.done&&l.on<0&&d<6.5&&!story.film){l.on=0;cast.look(id,'player');story._once('line',asides.line,5)}
      if(l.on>=0&&!l.done&&(l.on+=dt)>1.6){l.done=true;cast.look(id,l.then)}
    }
    if(!this.next&&story.state.notes.length===0&&(story.quests.step('ashore')?.id==='clerk')){this.next=true;cast.walk('rower-1',[[lx-1.0,lz-5.9]],{pace:.8,then:()=>cast.look('zea-woman','rower-1')})}
  }
  stop(){
    if(this.gone)return;this.gone=true;const cast=this.story.cast;
    for(const c of crews)cast.remove(c.id);for(const l of line)cast.remove(l[0]);
    this.root.removeFromParent();if(this.story.shore===this)this.story.shore=null;
  }
}
