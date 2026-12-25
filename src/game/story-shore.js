// Zea on the first morning: two warships coming in under oars, crews on the
// beach, and a line of women who look each man in the face and then look at
// the next. Everything here is put away when the player leaves the harbour.
// The beach itself is in world/zea-beach.js, the crowd in living/beach-folk.js.
import * as THREE from 'three/webgpu';
import {ship} from '../world/port-kit.js';
import {declareFinish} from '../materials/finish.js';
import {hearthSmoke} from '../world/hearth-smoke.js';
import {FIRES} from '../geo/zea-beach.js';
import {landing} from '../living/beach-folk.js';
import {aboard} from '../world/boats-afloat.js';
import {buildCart} from './story-ride.js';
import {spots} from './story-acts.js';
import {firstLight} from './story-sounds.js';
import {people as names,asides} from './story-text.js';
const [lx,lz]=spots.line;
const line=[['women-1',lx+.4,lz+3.6,'cloak'],['women-2',lx+.9,lz+1.2,'clasp'],['women-3',lx+.2,lz-.9,'folded'],['women-4',lx+.9,lz-3.2,'chin']];
const crews=[
  {id:'rower-1',at:[lx-3.2,lz-5.4],yaw:1.5,clip:'idle'},{id:'rower-2',at:[-6661.4,3862.6],yaw:.7,clip:'hip'},
  {id:'rower-3',at:[-6656,3855.9],yaw:-.6,clip:'squat'},{id:'rower-4',at:[-6661.2,3857.0],yaw:-1.6,clip:'peer'}];
// Others in the line, who have nothing to say. One sits, one holds a child
// that has gone to sleep on her, one goes when she has seen enough.
const woman=(seed,age,cloth,border,more={})=>({seed,sex:'women',age,cloth,border,pattern:0,wears:['veil'],...more});
const others=[
  {id:'line-sits',at:[lx+1.5,lz+5.2],yaw:-1.5,clip:'ground',who:woman(431,'elder',0x57606b,0xb7a887)},
  {id:'line-mother',at:[lx+1.5,lz-5.3],yaw:-1.45,clip:'folded',who:woman(447,'adult',0x7d5a35,0xe2d2a8)},
  {id:'line-goes',at:[lx+.2,lz-4.4],yaw:-1.6,clip:'cloak',who:woman(463,'adult',0x6f7a57,0xd9cba4)}];
const child={sex:'men',age:'child',dress:'tunic',seed:58,cloth:0xb9a27a,border:0x8d7350,tall:.47,shod:false};
const fleet=[ // from, to, seconds of the approach already gone
  {from:[-6800,3879],to:[-6702,3867.5],gone:44,pace:1.5},{from:[-6870,3907],to:[-6752,3882],gone:18,pace:1.7}];

// Mist that the night has left on the harbour: a few long veils standing on
// the water, thin at both ends, gone when the sun is well up.
const sheets=[[-6694,3870,70,3.2],[-6716,3862,120,4.4],[-6746,3872,170,5.6],[-6790,3860,240,7.5],[-6850,3872,320,10],[-6930,3866,380,13]],SLANT=Math.PI/2-.12;
/** Who swims into a veil finds none: it has sunk to the water before him, and stands again behind him. Metres of height of the i-th for a swimmer there. */
export const veil=(i,at)=>{const [x,z,,h]=sheets[i],d=Math.abs((at.x-x)*Math.sin(SLANT)+(at.z-z)*Math.cos(SLANT)),k=Math.max(0,Math.min(1,(d-7)/15));return h*k*k*(3-2*k)};
function mist(){
  const m=new THREE.MeshBasicMaterial({name:'Zea mist',color:0xffffff,transparent:true,depthWrite:false,side:THREE.DoubleSide,fog:false});
  declareFinish(m,{kind:'plain'});m.userData.keepShader=true;const u=m.userData.u={time:{value:0},thick:{value:0},tone:{value:new THREE.Color(.62,.60,.62)}};
  m.customProgramCacheKey=()=>'zea-mist-1';
  m.onBeforeCompile=s=>{
    s.uniforms.mTime=u.time;s.uniforms.mThick=u.thick;s.uniforms.mTone=u.tone;
    s.vertexShader='varying vec3 vMist;varying vec2 vMistUv;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n  vMistUv=uv;vMist=(instanceMatrix*vec4(position,1.)).xyz;');
    s.fragmentShader=`varying vec3 vMist;varying vec2 vMistUv;uniform float mTime,mThick;uniform vec3 mTone;
      float mH(vec2 p){p=fract(p*vec2(.1031,.1137));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
      float mN(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mH(i),mH(i+vec2(1,0)),f.x),mix(mH(i+vec2(0,1)),mH(i+vec2(1,1)),f.x),f.y);}
      `+s.fragmentShader.replace('#include <color_fragment>',`#include <color_fragment>
        vec2 p=vec2(vMist.z*.035+vMist.x*.02+mTime*.018,vMist.y*.30-mTime*.012);
        float roll=.55*mN(p)+.30*mN(p*2.7+3.)+.15*mN(p*6.1);
        float high=vMistUv.y,a=smoothstep(.0,.05,high)*pow(1.-high,1.6)*smoothstep(.0,.16,vMistUv.x)*smoothstep(1.,.84,vMistUv.x);
        diffuseColor=vec4(mTone,a*smoothstep(.16,.78,roll+.22*(1.-high))*mThick);`);
  };
  const o=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1).translate(0,.5,0),m,sheets.length),q=new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),SLANT);
  sheets.forEach(([x,z,w,h],i)=>o.setMatrixAt(i,new THREE.Matrix4().compose(new THREE.Vector3(x,-.05,z),q,new THREE.Vector3(w,h,1))));
  o.computeBoundingSphere();o.name='story mist';o.castShadow=o.userData.castShadow=o.receiveShadow=false;o.renderOrder=30;return o;
}

export class Shore{
  constructor(story){
    this.story=story;this.t=0;landing.on=true;
    const engine=story.xp.engine,cast=story.cast,root=this.root=new THREE.Group();root.name='story shore';
    const parts=ship('trireme',{oars:true,seed:.62});
    this.ships=fleet.map((f,i)=>{
      const g=new THREE.Group(),d=Math.hypot(f.to[0]-f.from[0],f.to[1]-f.from[1]);
      for(const p of parts){const m=new THREE.Mesh(p.geometry,p.material);m.castShadow=m.userData.castShadow=false;m.receiveShadow=true;g.add(m)}
      g.rotation.y=Math.atan2(f.to[0]-f.from[0],f.to[1]-f.from[1]);root.add(g);return {...f,g,d,s:Math.min(d*.8,f.gone*f.pace),way:1,men:aboard('trireme',.62,9+i)};
    });
    this.mist=mist();root.add(this.mist);
    // Breakfast on the beach, and the first hearths of the houses behind it.
    this.smoke=hearthSmoke([...FIRES.map(([x,z],i)=>[x,cast.ground(x,z)+.75,z,8+i*2,3.6,.17]),...[[-6582,3838],[-6571,3866],[-6560,3851],[-6548,3882],[-6536,3826]].map(([x,z],i)=>[x,cast.ground(x,z)+5.5,z,17+i%3*4,7,.22])],'story smoke');this.smoke.u.tone.value.setRGB(.42,.42,.47);root.add(this.smoke.mesh);
    this.cart=buildCart(engine);
    if(this.cart){const [x,z]=[spots.carter[0]+2.6,spots.carter[1]-1.4];this.cart.position.set(x,cast.ground(x,z),z);this.cart.rotation.y=1.9;root.add(this.cart)}
    engine.addWorld(root);
    for(const c of crews)cast.place(c.id,{x:c.at[0],z:c.at[1],yaw:c.yaw,clip:c.clip,who:names[c.id].who});
    for(const [id,x,z,clip] of line)cast.place(id,{x,z,yaw:-1.55+.25*Math.sin(z*3),clip,who:{...names[id].who,wears:['veil']}});
    for(const o of others)cast.place(o.id,{x:o.at[0],z:o.at[1],yaw:o.yaw,clip:o.clip,who:o.who});
    {const [x,z]=others[1].at,y=others[1].yaw,dx=Math.sin(y),dz=Math.cos(y);
      cast.place('line-child',{x:x+dx*.20+dz*.05,z:z+dz*.20-dx*.05,y:cast.ground(x,z)+.67,yaw:y+Math.PI-.15,clip:'stand',who:child,ghost:true})}
    this.looks=new Map(line.map(([id],i)=>[id,{on:-1,done:false,then:crews[i].id}]));
  }
  update(dt){
    // Behind the cards everything is there and waits for him.
    const dark=!!this.story.unseen;if(dark)dt=0;
    this.t+=dt;const story=this.story,cast=story.cast,w=story.xp.walker.worldPos,hour=story.xp.getHour(),u=this.mist.material.userData.u;
    if(story.quests.done('ashore')||Math.hypot(w.x-spots.shore[0],w.z-spots.shore[1])>420)return this.stop();
    for(const s of this.ships){
      const left=s.d-s.s;s.way+=((s.men.free(w)?1:0)-s.way)*(1-Math.exp(-1.2*dt));s.s+=Math.min(1,left/22)*s.pace*s.way*dt; // for a man in the water they hold water
      const k=s.s/s.d,x=s.from[0]+(s.to[0]-s.from[0])*k,z=s.from[1]+(s.to[1]-s.from[1])*k;
      s.g.position.set(x,.02+.05*Math.sin(this.t*.7+x),z);s.g.rotation.z=.012*Math.sin(this.t*.6+z);
      s.men.go({x,y:s.g.position.y,z,yaw:s.g.rotation.y,pitch:0,roll:s.g.rotation.z},this.t);s.men.board(cast.life);
    }
    u.time.value=this.t;u.thick.value=.62*Math.max(0,Math.min(1,(7.4-hour)/1.3));this.mist.visible=u.thick.value>.01;
    if(this.mist.visible)for(let i=0,a=this.mist.instanceMatrix;i<sheets.length;i++){const h=veil(i,w);if(Math.abs(a.array[16*i+5]-h)>.004){a.array[16*i+5]=h;a.needsUpdate=true}}
    this.smoke.update(this.t);
    if(dark)return;
    (this.sound??=firstLight(story.xp.audio)).update(dt,Math.max(0,Math.min(1,1-(w.x+6664)/34)));
    // A face, a second and a half, and then the next man. Nobody looks twice.
    for(const [id,l] of this.looks){
      const h=cast.head(id),d=Math.hypot(h.x-w.x,h.z-w.z);
      if(!l.done&&l.on<0&&d<6.5&&!story.film){l.on=0;cast.look(id,'player');story._once('line',asides.line,5)}
      if(l.on>=0&&!l.done&&(l.on+=dt)>1.6){l.done=true;cast.look(id,l.then)}
    }
    if(!this.left&&this.t>22&&!story.film&&!story.chase){
      this.left=true;cast.walk('line-goes',[[lx+4,lz-4.0],[lx+17,lz-3.4],[lx+34,lz-6.0]],{pace:.82,then:()=>cast.remove('line-goes')});
    }
    if(!this.next&&story.state.notes.length===0&&(story.quests.step('ashore')?.id==='clerk')){this.next=true;cast.walk('rower-1',[[lx-1.0,lz-5.9]],{pace:.8,then:()=>cast.look('zea-woman','rower-1')})}
  }
  stop(){
    if(this.gone)return;this.gone=true;landing.on=false;this.sound?.stop();const cast=this.story.cast;
    for(const c of crews)cast.remove(c.id);for(const l of line)cast.remove(l[0]);for(const o of others)cast.remove(o.id);cast.remove('line-child');
    for(const s of this.ships)s.men.leave();
    this.root.removeFromParent();if(this.story.shore===this)this.story.shore=null;
  }
}
