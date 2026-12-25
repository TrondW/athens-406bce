// Work done with the hands: firing a kiln, and finding one flute among
// twenty-four with the eyes shut. Nothing here can be failed. It can only
// take longer.
import * as THREE from 'three/webgpu';
import {h} from '../ui/experience.js';
import {play} from './story-sounds.js';
import {firing,flutes} from './story-text.js';
import {kilns,yard,yardPoint} from '../city/kerameikos-yard.js';
import {fires} from '../materials/fire-kit.js';
import {THROW} from './hero-gestures.js';
import {load} from '../living/film-loads.js';
import {goodsMaterial} from '../world/house-fronts.js';
import {victorRibbon} from './story-props.js';
import {spots} from './story-acts.js';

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
/** What the fire looks like and what Myrto says about it come from this one number, 0 to 1. */
export const READY=.86,RED=.36;
export const word=heat=>heat>=READY?'hot':heat>=RED?'warm':'feed';
const ramp=(x,a,b)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t)};
/** Red as long as she calls it red. It turns to egg yolk just before she says so. */
export const colour=h=>{const y=ramp(h,READY-.05,READY),r=ramp(h,0,READY-.06);return [.55+.95*r+.35*y,.05+.17*r+.54*y,.008+.02*r+.06*y]};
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
    this.angle=a;this.s=s;story.xp.engine.addWorld(root);this.shown=this.heat;
    // The bundle lies at his right hand, and he throws one billet at a time.
    story.laid='wood';story._inHand();this.near=[x+Math.sin(a)*(3.35*s+1.04)-Math.cos(a)*.60,z+Math.cos(a)*(3.35*s+1.04)+Math.sin(a)*.60];
    this.heap=new THREE.Mesh(load('hand','wood'),this.goods=goodsMaterial());this.heap.position.set(this.near[0],story.cast.ground(...this.near)+.26,this.near[1]);this.heap.rotation.y=a+.5;this.heap.castShadow=this.heap.receiveShadow=true;
    this.log=new THREE.Mesh(load('hand','billet'),this.goods);this.log.castShadow=true;this.log.visible=false;this.from3=new THREE.Vector3();root.add(this.heap,this.log);
    this.from=story.xp.getHour();this.say(firing.feed,'Myrto');this._keys();
  }
  _keys(){this.keys(['E','A','Wood',()=>this.wood()],['Q','▶',this.shut?'Open the vent':'Shut the vent',()=>this.vent()])}
  wood(){
    if(this.toss||this.stage==='done')return;this.toss={t:0};this.story.hero?.play?.('throw');
  }
  // One press, one billet: out of the heap, out of his hand, into the fire. Only there does it burn.
  _toss(dt){
    const q=this.toss,b=this.story.hero?.body,m=this.log;if(!q)return;q.t+=dt;const u=q.t/THROW.time,fly=.34;
    if(b?.root.visible&&u>=THROW.grab&&u<THROW.go){
      b.pose.hold('R',m.position).multiplyScalar(b.root.scale.x).applyAxisAngle(up,b.root.rotation.y).add(b.root.position);this.from3.copy(m.position);m.visible=true;m.rotation.set(Math.PI/2-.25,this.angle+Math.PI,0,'YXZ');
    }else if(u>=THROW.go){
      const v=Math.min(1,(q.t-THROW.go*THROW.time)/fly),M=this.mouth;if(!m.visible&&v<1)m.visible=!!b?.root.visible;
      if(m.visible)m.position.set(this.from3.x+(M[0]-this.from3.x)*v,this.from3.y+(M[1]-this.from3.y)*v+.22*Math.sin(Math.PI*v),this.from3.z+(M[2]-this.from3.z)*v),m.rotation.x=Math.PI/2-.25+v*2.2;
      if(v>=1&&!q.in){q.in=true;m.visible=false;this._burn()}
    }
    if(q.in&&u>=1)this.toss=null;
  }
  _burn(){
    play(this.xp.audio,'wood');this.logs=(this.logs??0)+1;this.heat=Math.min(1.04,Math.max(this.heat+.21,.12+.16*this.logs));if(this.shut)return;this.flare=1;
    if(this.stage==='feed')this.tell=.45;
  }
  _tell(){const w=word(this.heat);this.say(firing[w],'Myrto');if(w==='hot')this.stage='shut'}
  vent(){
    if(this.since<.25)return;this.since=0;
    if(this.stage==='feed')return this.say(firing.feed,'Myrto');
    if(this.stage==='shut'){this.shut=true;this.stage='smoke';this.in=0;play(this.xp.audio,'vent');this.say(firing.smoke,'Myrto');return this._keys()}
    if(this.stage==='smoke')return this.say(firing.early,'Myrto');
    if(this.stage==='open'){this.shut=false;this.stage='done';this.in=0;play(this.xp.audio,'vent');this.say(firing.done,'Myrto');this.T.foot.classList.add('off')}
  }
  update(dt){
    this._toss(dt);if(this.tell>0&&(this.tell-=dt)<=0)this._tell();
    this.t+=dt;this.since+=dt;this.in=(this.in??0)+dt;
    const floor=this.stage==='feed'?.12:.78;this.heat=Math.max(Math.min(this.heat,floor),this.heat-(this.shut?.004:.016)*dt);
    if(this.stage==='smoke'&&this.in>8){this.stage='open';this.in=0;this.say(firing.open,'Myrto')}
    if(this.stage==='open'&&this.in>9&&!this.nudged){this.nudged=true;this.say(firing.late,'Myrto')}
    if(this.stage==='done'&&this.in>4.5)return this.end();
    this.smoke+=((this.shut?1:this.stage==='done'?.25:.18)-this.smoke)*Math.min(1,dt*.7);
    // The evening goes by with the work.
    const part={feed:0,shut:.4,smoke:.5,open:.8,done:1}[this.stage];this.past=(this.past??0)+(part-(this.past??0))*Math.min(1,dt*.5);
    this.xp.setTime(this.from+this.past*2.2);
    this.shown+=(this.heat-this.shown)*Math.min(1,dt*7);this.flare=Math.max(0,(this.flare??0)-dt*1.6);const hue=colour(this.shown);
    const H=this.shut?this.shown*.5:this.shown,f=1+.25*this.flare+.07*Math.sin(this.t*11)+.05*Math.sin(this.t*17.3);
    this.glow.forEach((m,i)=>{m.material.opacity=Math.min(1,[.55,.10,.024][i]*(.25+H)*f)*(i?1-.45*(this.past??0):1);const g=[1.5,1.0,.7][i];m.material.color.setRGB(g*hue[0],g*hue[1],g*hue[2])});
    this.fire.scale.setScalar(.45+.62*H);this.fire.visible=H>.08;
    this.flue.userData.fireSmoke=this.smoke;
    const k=this.xp.settings.motion==='off'?0:Math.min(1,this.t/26)*.16,e=this.eye,m=this.mouth,up=this.shut?.55:.12;this.tilt=(this.tilt??.12)+(up-(this.tilt??.12))*Math.min(1,dt*.8);
    this.xp._place([e[0]+(m[0]-e[0])*k*.5,e[1],e[2]+(m[2]-e[2])*k*.5],[m[0]*.8+this.top[0]*.2,m[1]+this.tilt,m[2]*.8+this.top[2]*.2],48);
  }
  key(e){if(e.repeat)return;if(['KeyE','Space','Enter'].includes(e.code))this.wood();else if(['KeyQ','KeyR'].includes(e.code))this.vent();else if(e.code==='Escape')this.end()}
  pad(act){if(act==='map_confirm')this.wood();else if(act==='map_next'||act==='map_prev')this.vent();else if(act==='close_modal')this.end()}
  close(){
    this.heap.removeFromParent();this.log.removeFromParent();
    // The mouth stays red until morning.
    {const e=this.story._entry('myrto');if(e)this.story._put(e)}
    this.fire.visible=false;this.glow.forEach((m,i)=>{m.material.opacity=[.5,.12,.03][i];m.material.color.setRGB(1.5,.42,.07)});
    this.flue.userData.fireSmoke*=.4;this.story.embers=()=>{this.story.embers=null;this._out()};
  }
  _out(){this.root.removeFromParent();for(const m of this.glow)m.material.dispose();this.fire.geometry.dispose();this.flue.geometry.dispose();this.map.dispose()}
}

// ---- the ribbon ----
// Six quiet seconds: two hands bring a ribbon round the stone, tie a bow and
// let go, and the face above looks where it always looks.
const up=new THREE.Vector3(0,1,0),N=30,R=.176;
export class Bow{
  constructor(story,done){
    this.story=story;this.xp=story.xp;this.done=done;this.t=0;const [x,z]=spots.herm,y=this.y=story.cast.ground(x,z);this.at=[x,z];
    this.still=this.xp.settings.motion==='off';story.talk._stand(x-.20,z+.53,2.76);story.cast.stay?.('mikon');
    if(story.cast.has('mikon'))story.cast.place('mikon',{x:x-1.55,z:z+.25,yaw:1.7,clip:'idle',who:story.cast.people?.get('mikon')?.who,ghost:true});
    const g=this.root=new THREE.Group();g.position.set(x,y,z);g.name='story ribbon';
    this.bow=victorRibbon();this.mat=this.bow.children[0].material;g.add(this.bow);for(const c of this.bow.children)c.visible=false;
    const geo=this.geo=new THREE.BufferGeometry(),idx=[];this.p=new Float32Array(4*N*3);
    for(let h=0;h<2;h++)for(let i=0;i<N-1;i++){const a=2*(h*N+i);idx.push(a,a+2,a+1,a+1,a+2,a+3)}
    geo.setAttribute('position',new THREE.BufferAttribute(this.p,3));geo.setIndex(idx);this.band=new THREE.Mesh(geo,this.mat);this.band.frustumCulled=false;this.band.receiveShadow=true;g.add(this.band);
    this.xp.engine.addWorld(g);this.hand=[new THREE.Vector3(),new THREE.Vector3()];this.goal=new THREE.Vector3();this.elbow=[new THREE.Vector3(.75,-.45,-.1),new THREE.Vector3(-.75,-.45,-.1)];this.fingers=new THREE.Vector3();this.thumb=new THREE.Vector3(0,1,0);
    const o=story.hero;if(o)o.gesture={draw:(p,u,w)=>this._arms(p,w),t:0,time:1e6,w:0};
    story.talk.light?.(true);this._place();
  }
  // Where the right (0) and the left hand (1) are, about the middle of the stone, and how far the bow has come.
  _place(){
    const t=this.t,a=ramp(t,.5,2.0),b=ramp(t,1.8,2.5),c=ramp(t,2.6,4.1),d=ramp(t,4.1,4.45)*(1-ramp(t,4.45,4.8)),e=ramp(t,4.9,5.9);this.made=c;this.off=e;
    this.hand.forEach((v,i)=>{const s=i?-1:1;v.set(s*(.225-.115*a-.075*b+.13*c+.035*d+.06*e),1.105+.012*b+.018*c-.42*e,.02+(R+.045-.02)*a+.02*b+.03*c+.16*e+(i?0:.09*(1-a)))});
    // From the middle of the back round the corner to the hand that draws it.
    const path=(u,s,out)=>{const l=u*4*R;if(l<R){out[0]=s*l;out[2]=-R}else if(l<3*R){out[0]=s*R;out[2]=l-2*R}else{out[0]=s*(4*R-l);out[2]=R}};
    const q=this.q??=[0,0,0],far=.52+.35*a+.23*b;
    for(let h=0;h<2;h++){const s=h?-1:1,v=this.hand[h],U=Math.min(1,far+(h?0:.12*(1-a)));for(let i=0;i<N;i++){const k=i/(N-4);if(i<N-3)path(Math.min(U,k*U),s,q);else{const m=(i-N+4)/3;path(U,s,q);q[0]+=(v.x-q[0])*m;q[2]+=(v.z-q[2])*m}
      const y=i<N-3?1.102:1.102+(v.y-1.102)*((i-N+4)/3),n=6*(h*N+i);this.p.set([q[0],y-.016,q[2],q[0],y+.016,q[2]],n)}}
    this.geo.attributes.position.needsUpdate=true;this.geo.computeVertexNormals();
    const knot=[0,1.10,R+.012];this.band.visible=t<2.55;
    this.bow.children.forEach((m,i)=>{m.visible=t>=2.5;if(i>1){const tail=i%2===1,k=Math.max(.02,tail?ramp(t,2.5,3.4):c);m.scale.setScalar(k);m.position.set(knot[0]*(1-k),knot[1]*(1-k),knot[2]*(1-k));if(tail&&!this.still)m.rotation.x=.02*Math.sin(t*1.7+i)*e}});
  }
  _arms(p,w){
    const o=this.story.hero,r=o.body.root,s=1/r.scale.x,keep=w*(1-this.off);p.bend('Spine1',axisX,.10*keep);p.bend('Head',axisX,.20*keep);
    this.hand.forEach((v,i)=>{
      const g=this.goal.set(v.x+this.at[0]-r.position.x,v.y+this.y-r.position.y,v.z+this.at[1]-r.position.z).applyAxisAngle(up,-r.rotation.y).multiplyScalar(s),side=i?'L':'R',from=p.hold(side).clone();
      // He faces north, so that his right hand is east of the stone.
      p.reach(side,from.lerp(g,keep),{elbow:this.elbow[i?0:1],fingers:this.fingers.set(i?-.35:.35,.05,1),thumb:this.thumb,turn:keep});if(keep>.05)p.grip(side,keep>.5?'pinch':.3);
    });
  }
  update(dt){
    this.t+=dt*(this.still?1.6:1);this._place();const [x,z]=this.at,y=this.y,k=this.still?1:ramp(this.t,4.4,7);
    // From the open side, on the hands; and then a little up, to the face.
    const e=[x+.74-.10*k,y+1.40+.16*k,z+1.22+.62*k],a=[x-.03,y+1.13+.30*k,z+.16];this.xp._place(e,a,44);
    const u=this.xp.engine.post?.uniforms;if(u?.focusBlend){u.focusDistance.value=Math.hypot(e[0]-a[0],e[1]-a[1],e[2]-a[2]);u.focusBlend.value=1;if(u.inspectionLens)u.inspectionLens.value=.035}
    if(this.t>7)this.end();
  }
  end(){
    if(this.gone)return;this.gone=true;const o=this.story.hero,w=this.xp.walker,c=this.xp.engine.camera,u=this.xp.engine.post?.uniforms;if(o?.gesture)o.gesture=null;if(o?.motion)o.motion.gesture=null;
    if(u?.focusBlend){u.focusBlend.value=0;if(u.inspectionLens)u.inspectionLens.value=0}
    this.root.removeFromParent();this.geo.dispose();this.story.talk.light?.(false);c.fov=w._currentFov=w.baseFov;c.updateProjectionMatrix();this.story.props.tie();this.done();
  }
  key(e){if(!e.repeat&&this.t>1&&['KeyE','Space','Enter','Escape'].includes(e.code))this.end()}
  pad(act){if(this.t>1&&['map_confirm','close_modal'].includes(act))this.end()}
}
const axisX=new THREE.Vector3(1,0,0);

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
