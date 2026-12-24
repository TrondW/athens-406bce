// Work done with the hands: firing a kiln, and finding one flute among
// twenty-four with the eyes shut. Nothing here can be failed. It can only
// take longer.
import * as THREE from 'three/webgpu';
import {h} from '../ui/experience.js';
import {play} from './story-sounds.js';
import {firing,flutes} from './story-text.js';
import {kilns,yard,yardPoint} from '../city/kerameikos-yard.js';
import {fires} from '../materials/fire-kit.js';

export class Hands{
  constructor(story,done){
    this.story=story;this.xp=story.xp;this.done=done;this.t=0;this.T=story.talk;
    this.T.el.classList.add('hands');this.T.el.hidden=false;this.T.thing.hidden=true;this.T.options.hidden=true;this.T.whoEl.textContent='';
  }
  say(text,who=''){const T=this.T;T.whoEl.textContent=who;T.lineEl.textContent=text;T.lineEl.classList.toggle('stage',!who);T._again(T.box)}
  keys(...list){
    const pad=this.xp.walker.activeInputDevice==='gamepad',touch=this.xp.touch.on;
    this.T.foot.classList.remove('off');
    this.T.foot.replaceChildren(...list.flatMap(([k,p,text,run])=>touch?[h('button',{onclick:e=>{e.stopPropagation();run()}},text)]:[h('kbd',null,pad?p:k),text,h('span')]));
  }
  end(){
    if(this.gone)return;this.gone=true;const T=this.T,c=this.xp.engine.camera,w=this.xp.walker;
    T.el.classList.remove('hands','blind');T.el.style.removeProperty('--blind');T.el.hidden=true;c.fov=w._currentFov=w.baseFov;c.updateProjectionMatrix();
    const u=this.xp.engine.post?.uniforms;if(u?.focusBlend)u.focusBlend.value=0;
    this.close?.();this.done();
  }
}

// ---- the kiln ----
export class Fire extends Hands{
  constructor(story,done){
    super(story,done);this.heat=.12;this.stage='feed';this.shut=false;this.smoke=0;this.since=0;
    // The mouth of the big kiln, in its own frame: the arch faces local +Z.
    const k=kilns[1],[x,z]=yardPoint(k.u,k.v),a=yard.rotY+k.angle,y=story.cast.ground(x,z),s=k.scale;
    this.mouth=[x+Math.sin(a)*3.35*s,y+.42*s,z+Math.cos(a)*3.35*s];this.top=[x,y+3.5*s,z];
    this.eye=[x+Math.sin(a+.22)*6.3,y+1.35,z+Math.cos(a+.22)*6.3];
    // He stands to the left of the mouth, all of him in the picture.
    {const d=3.35*s+.7,X=x+Math.sin(a)*d-Math.cos(a),Z=z+Math.cos(a)*d+Math.sin(a);this.T._stand(X,Z,a+Math.PI-.7);
      // Myrto on the other side of the mouth, the boy behind him: nobody before the fire.
      const c=story.cast,put=(id,along,out,yaw)=>{if(c.has(id))c.place(id,{x:x+Math.sin(a)*(3.35*s+out)+Math.cos(a)*along,z:z+Math.cos(a)*(3.35*s+out)-Math.sin(a)*along,yaw,clip:'idle'})};
      c.stay?.('mikon');put('myrto',1.05,.15,a-1.2);put('mikon',-2.1,.1,a+1.9);c.look('mikon',null)}
    const dot=document.createElement('canvas');dot.width=dot.height=128;const g=dot.getContext('2d'),r=g.createRadialGradient(64,64,0,64,64,64);
    // A bell, not a cone: a cone that is brighter than white shows its rim as a disc.
    for(let i=0;i<=16;i++){const u=i/16;r.addColorStop(u,`rgba(255,255,255,${(Math.exp(-5.2*u*u)*(1-u**4)).toFixed(4)})`)}g.fillStyle=r;g.fillRect(0,0,128,128);
    const map=this.map=new THREE.CanvasTexture(dot),sprite=(blending)=>new THREE.Sprite(new THREE.SpriteMaterial({map,transparent:true,depthWrite:false,blending,opacity:0}));
    const root=this.root=new THREE.Group();root.name='story kiln fire';
    this.glow=[0,1,2].map(i=>{const m=sprite(THREE.AdditiveBlending);m.scale.setScalar([.95,2.2,4.6][i]);m.position.set(this.mouth[0]-Math.sin(a)*.25*(2-i)*s,this.mouth[1]+.06*i,this.mouth[2]-Math.cos(a)*.25*(2-i)*s);root.add(m);return m});
    this.fire=fires([['oven',{bowl:.21*s,height:.80*s}]],'story kiln:mouth');this.fire.position.set(this.mouth[0]+Math.sin(a)*.03,this.mouth[1]-.24*s,this.mouth[2]+Math.cos(a)*.03);
    this.flue=fires([['flue',{bowl:.34*s,smoke:1}]],'story kiln:vent');this.flue.position.set(...this.top);root.add(this.fire,this.flue);
    this.angle=a;this.s=s;story.xp.engine.addWorld(root);
    this.from=story.xp.getHour();this.say(firing.feed,'Myrto');this._keys();
  }
  _keys(){this.keys(['E','A','Wood',()=>this.wood()],['Q','▶',this.shut?'Open the vent':'Shut the vent',()=>this.vent()])}
  wood(){
    if(this.since<.25)return;this.since=0;play(this.xp.audio,'wood');this.logs=(this.logs??0)+1;this.heat=Math.min(1.04,Math.max(this.heat+.17,.12+.13*this.logs));
    if(this.stage==='feed')this.say(this.heat>.86?firing.hot:this.heat>.5?firing.warm:firing.feed,'Myrto');
    if(this.stage==='feed'&&this.heat>.86)this.stage='shut';
  }
  vent(){
    if(this.since<.25)return;this.since=0;
    if(this.stage==='feed')return this.say(firing.feed,'Myrto');
    if(this.stage==='shut'){this.story.laid='wood';this.story._inHand();this.shut=true;this.stage='smoke';this.in=0;play(this.xp.audio,'vent');this.say(firing.smoke,'Myrto');return this._keys()}
    if(this.stage==='smoke')return this.say(firing.early,'Myrto');
    if(this.stage==='open'){this.shut=false;this.stage='done';this.in=0;play(this.xp.audio,'vent');this.say(firing.done,'Myrto');this.T.foot.classList.add('off')}
  }
  update(dt){
    this.t+=dt;this.since+=dt;this.in=(this.in??0)+dt;
    const floor=this.stage==='feed'?.12:.78;this.heat=Math.max(Math.min(this.heat,floor),this.heat-(this.shut?.004:.016)*dt);
    if(this.stage==='smoke'&&this.in>8){this.stage='open';this.in=0;this.say(firing.open,'Myrto')}
    if(this.stage==='open'&&this.in>9&&!this.nudged){this.nudged=true;this.say(firing.late,'Myrto')}
    if(this.stage==='done'&&this.in>4.5)return this.end();
    this.smoke+=((this.shut?1:this.stage==='done'?.25:.18)-this.smoke)*Math.min(1,dt*.7);
    // The evening goes by with the work.
    const part={feed:0,shut:.4,smoke:.5,open:.8,done:1}[this.stage];this.past=(this.past??0)+(part-(this.past??0))*Math.min(1,dt*.5);
    this.xp.setTime(this.from+this.past*2.2);
    const H=this.shut?this.heat*.5:this.heat,f=1+.07*Math.sin(this.t*11)+.05*Math.sin(this.t*17.3);
    const colour=(m,h,gain)=>m.material.color.setRGB(gain*(.55+1.6*h),gain*(.09+1.05*h*h),gain*(.015+.5*h**4));
    this.glow.forEach((m,i)=>{m.material.opacity=Math.min(1,[.55,.10,.024][i]*(.25+H)*f)*(i?1-.45*(this.past??0):1);colour(m,H,[1.5,1.0,.7][i])});
    this.fire.scale.setScalar(.45+.62*H);this.fire.visible=H>.08;
    this.flue.userData.fireSmoke=this.smoke;
    const k=this.xp.settings.motion==='off'?0:Math.min(1,this.t/26)*.16,e=this.eye,m=this.mouth,up=this.shut?.55:.12;this.tilt=(this.tilt??.12)+(up-(this.tilt??.12))*Math.min(1,dt*.8);
    this.xp._place([e[0]+(m[0]-e[0])*k*.5,e[1],e[2]+(m[2]-e[2])*k*.5],[m[0]*.8+this.top[0]*.2,m[1]+this.tilt,m[2]*.8+this.top[2]*.2],48);
  }
  key(e){if(e.repeat)return;if(['KeyE','Space','Enter'].includes(e.code))this.wood();else if(['KeyQ','KeyR'].includes(e.code))this.vent();else if(e.code==='Escape')this.end()}
  pad(act){if(act==='map_confirm')this.wood();else if(act==='map_next'||act==='map_prev')this.vent();else if(act==='close_modal')this.end()}
  close(){
    // The mouth stays red until morning.
    {const e=this.story._entry('myrto');if(e)this.story._put(e)}
    this.fire.visible=false;this.glow.forEach((m,i)=>{m.material.opacity=[.5,.12,.03][i];m.material.color.setRGB(1.5,.42,.07)});
    this.flue.userData.fireSmoke*=.4;this.story.embers=()=>{this.story.embers=null;this._out()};
  }
  _out(){this.root.removeFromParent();for(const m of this.glow)m.material.dispose();this.fire.geometry.dispose();this.flue.geometry.dispose();this.map.dispose()}
}

// ---- the fourth flute ----
export class Flutes extends Hands{
  constructor(story,done){
    super(story,done);this.i=0;const w=this.xp.walker,p=w.worldPos;this.eye=[p.x,p.y-.12,p.z];
    const at=story.quests.step('flute')?.at??[p.x,p.z-1];this.face=[at[0],p.y-.25,at[1]-1.4];
    this.T.el.classList.add('blind');this.xp.audio?.pluck?.(1);this.say('Shut your eyes.');this._keys();
  }
  _keys(){this.keys(['D','▶','Next flute',()=>this.move(1)],['A','◀','Back',()=>this.move(-1)],['E','A','This one',()=>this.take()])}
  move(n){
    if(this.found||this.t<.4)return;this.i=Math.max(1,Math.min(6,this.i+n));this.felt=true;
    play(this.xp.audio,this.i===4?'handdeep':'hand');this.say(['','The first','The second','The third','The fourth','The fifth','The sixth'][this.i]+'. '+flutes[this.i-1]);
  }
  take(){
    if(this.found||this.t<.4)return;if(!this.i)return this.move(1);
    if(this.i!==4)return this.say('No. This one is as it should be.');
    this.found=this.t;play(this.xp.audio,'handdeep');this.say('Here. Nobody saw.');this.T.foot.classList.add('off');
  }
  update(dt){
    this.t+=dt;
    const lift=this.found?Math.min(1,(this.t-this.found)/2.2):0,shut=Math.min(1,this.t/1.1)*(1-lift);
    this.T.el.style.setProperty('--blind',(shut*.965).toFixed(3));
    const x=(this.i-3.5)*.05;this.x=(this.x??0)+(x-(this.x??0))*Math.min(1,dt*4);
    this.xp._place([this.eye[0]+this.x,this.eye[1],this.eye[2]],[this.face[0]+this.x*2,this.face[1],this.face[2]],44);
    if(this.found&&this.t-this.found>3.6)this.end();
  }
  key(e){
    if(e.repeat)return;
    if(['KeyD','ArrowRight'].includes(e.code))this.move(1);else if(['KeyA','ArrowLeft'].includes(e.code))this.move(-1);
    else if(['KeyE','Space','Enter'].includes(e.code))this.take();else if(e.code==='Escape')this.end();
  }
  pad(act){if(act==='map_next')this.move(1);else if(act==='map_prev')this.move(-1);else if(act==='map_confirm')this.take();else if(act==='close_modal')this.end()}
}
