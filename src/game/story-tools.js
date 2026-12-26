// What he works with in the side tasks and never lets go of without a hand at it: the bucket of the garden well with its rope and
// its pole, and the basket at the winnowing. The crowd's own things (living/folk-props.js) hang on a movement: from one movement to
// the next they swing up from the ground through whoever holds them, and are gone when it ends. Here the thing is there first,
// where it stands or hangs, and the hands go to it.
//   Each has   update(dt)          every picture, from the work it belongs to (story-work.js); it says where the thing is
//              body(pose,m)        his back and knees for it, and
//              hands(pose,m)       both hands on it, asked for by hero-scene.js as often as something else has moved him
//              watch               does he look at his hands?
//              close()             the scene is over
// Without a body of his own (first person) a townsman does the work, with the crowd's movements; the thing is then where these have it.
import * as THREE from 'three/webgpu';
import {kit} from '../world/small-kit.js';
import {wellSweep} from '../world/farm-kit.js';
import {tones} from '../world/great-grove.js';
import {load} from '../living/film-loads.js';
import {goodsMaterial} from '../world/house-fronts.js';
import {strand,tube} from './story-pour.js';
import {go} from './hero-perform.js';
const {Vector3,Quaternion,Matrix4}=THREE,V=(x=0,y=0,z=0)=>new Vector3(x,y,z),X=V(1,0,0),Y=V(0,1,0),mix=(a,b,k)=>a+(b-a)*k,far=a=>Math.atan2(Math.sin(a),Math.cos(a));
const _a=V(),_b=V(),_f=V(),_t=V(),_e=V(),_g=V(),_h=V(),_q=new Quaternion(),_M=new Matrix4(),_s=V(),FEET=[0,1].map(()=>({P:V(),Q:new Quaternion(),knee:V()}));
/** Times of one thing for the times of another: [[from, to], …]. */
const at=(way,t)=>{for(let i=1;i<way.length;i++)if(t<way[i][0]||i===way.length-1){const [a,x]=way[i-1],[b,y]=way[i];return mix(x,y,Math.max(0,Math.min(1,(t-a)/(b-a))))}};

/** Hips down and back, the trunk over; his feet stay where they are. */
function bow(pose,{down=0,back=0,over=0}){
  ['L','R'].forEach((s,i)=>{const f=FEET[i];f.P.copy(pose.P(s+'_Foot'));f.Q.copy(pose.Q(s+'_Foot'));f.knee.copy(pose.P(s+'_Calf')).sub(pose.P(s+'_Thigh')).multiplyScalar(.3);f.knee.x+=i?-.10:.10;f.knee.z+=.5});
  pose.move('Pelvis',_a.copy(pose.P('Pelvis')).add(_b.set(0,-down,-back)));
  for(const [n,k] of [['Pelvis',.55],['Spine1',.27],['Spine2',.18]])pose.bend(n,X,over*k);
  pose.bend('Neck',X,-over*.22);pose.bend('Head',X,-over*.16);
  ['L','R'].forEach((s,i)=>{const f=FEET[i];pose.limb(s+'_Thigh',s+'_Calf',s+'_Foot',f.P,f.knee);pose.setQ(s+'_Foot',f.Q)});
}
/** Where a movement of the crowd has the thing of whoever makes it, in the city. */
function crowdHas(game,p,out){
  const S=game.cast.folk.sexes.men,k=S.clips[p.act],w=S.texture.image.width,e=S.texture.image.data,f=(p.time/k.seconds%1)*k.frames,a=Math.floor(f),u=f-a,o=4*3*(S.rig.columns-3),m=[];
  for(let i=0;i<12;i++)m[i]=mix(e[4*(k.row+a)*w+o+i],e[4*(k.row+Math.min(a+1,k.frames))*w+o+i],u);
  const big=p.look?.tall??.955;return out.set(...m,0,0,0,1).premultiply(_M.makeRotationY(p.yaw).setPosition(p.x,p.y,p.z).multiply(new Matrix4().makeScale(big,big,big)));
}
/** Water in a bucket: it stands below the staves, so little of the open sky is mirrored in it and the wood of the bottom shows. */
const inPail=()=>{
  const m=new THREE.MeshStandardMaterial({name:'water in a bucket',color:0xffffff,roughness:.09,metalness:0}),time=m.userData.time={value:0};m.userData.keepShader=true;
  m.onBeforeCompile=s=>{
    s.uniforms.uPail=time;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec2 vPail;').replace('#include <begin_vertex>','#include <begin_vertex>\nvPail=position.xz;');
    s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec2 vPail;uniform float uPail;')
      // Clear water: the staves show through it at the wall, and go down into the dark.
      .replace('#include <color_fragment>','#include <color_fragment>\nfloat pr=length(vPail),stave=1.-.16*smoothstep(.72,1.,pr)*smoothstep(.55,1.,sin(atan(vPail.y,vPail.x)*11.));diffuseColor.rgb=mix(vec3(.016,.0115,.0080),vec3(.105,.060,.034)*stave,smoothstep(.38,1.08,pr));')
      // Rings that run to the wall and back, and the edge where it climbs up the wood.
      .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nvec2 pd=vPail/max(pr,.001),pn=pd*(.030*sin(pr*21.-uPail*7.)+.018*sin(pr*37.+uPail*5.))+.020*vec2(sin(vPail.y*13.+uPail*3.1),sin(vPail.x*11.-uPail*2.7))-pd*.55*smoothstep(.93,1.,pr);normal=normalize(normal+(viewMatrix*vec4(pn.x,0.,pn.y,0.)).xyz);')
      // Most of the sky is hidden from it by the bucket and by him who holds it, and what is left has lost its blue.
      .replace('#include <opaque_fragment>','vec3 sky=reflectedLight.indirectSpecular;outgoingLight+=mix(vec3(dot(sky,vec3(.30,.59,.11))),sky,.35)*mix(.36,.62,smoothstep(.88,1.,pr))-sky;\n#include <opaque_fragment>')};
  m.customProgramCacheKey=()=>'pail-water-3';return m;
};
class Tool{
  constructor(work){
    this.work=work;this.g=work.story;this.root=work.root;this.watch=true;const s=this.g.hero?.scene;this.own=!!s&&!this.g.hero.away;if(this.own)s.work=this;
  }
  get man(){return this.g.cast.people?.get('lykos')?.p??null}
  /** One attitude for the whole work: what his hands and his back do comes from here. */
  still(p){p.rate=0;p.mix=0;p.time=.3}
  body(){}hands(){}
  close(){const s=this.g.hero?.scene;if(s?.work===this)s.work=null}
}
/** The hand of one side: from hanging (k 0) to where it holds (k 1). d: the way the fingers point, th: the thumb, el: the elbow. */
function hand(pose,side,k,goal,d,th,el,want){
  const x=side==='L'?1:-1;
  if(k<1){_g.set(x*.265,.80,.06).lerp(goal,k);_g.x+=x*.05*Math.sin(Math.PI*k);_f.set(0,-1,.12).lerp(d,k).normalize();_t.set(-x*.3,0,1).lerp(th,k);_e.set(x*.5,-.4,-.8).lerp(el,k)}
  else{_g.copy(goal);_f.copy(d);_t.copy(th);_e.copy(el)}
  pose.reach(side,_g.clone(),{elbow:_e.clone(),fingers:_f.clone(),thumb:_t.clone()});if(typeof want==='function')want(k);else pose.grip(side,mix(.35,want,k));
}

// ---- the well ----
/** m: how far the bucket goes down; how high its ears hang over the foot of the well; bow, foot and mouth, from the ears. */
const DEEP=1.6,HANGS=.96,BOW=.12,FOOT=-.28,WIDE=.165,ROPE=2.62,POST=[-2.35,2.543],ARM=[2.37,1.157];
/** Where he stands, from the middle of the well; the jar stands so far from him, and so far round to his left. */
export const WELL={stands:.80,jar:.68,round:1.40,over:.25};
/** Seconds after it is let go: up; the right hand to the bow; over to the rim; it stands there; lifted, he turns; it tips; it is empty; back. */
const T={up:[.05,1.15],bow:[1.0,1.35],side:[1.35,1.75],rim:[1.35,1.8],turn:1.95,lift:[2.0,2.7],tip:[2.75,3.15],run:[3.05,3.95],level:[4.05,4.4],back:[4.35,5.15],off:[5.05,5.4]};
export const POURED=T.run[0]+.05,DONE=5.45,TURN=[T.turn,T.back[0]];
const STROKE=.40,HIGH=1.56;
export class Bucket extends Tool{
  constructor(work){
    super(work);const yard=this.yard=work.xp.engine.scene?.getObjectByName?.('garden:yard-eridanos')??null,C=this.C=yard?yard.position.clone():V(work.at[0],work.y,work.at[1]);this.turned=(yard?.rotation.y??2.356)-Math.PI/2;
    const mat=yard?.material??(work.goods??=goodsMaterial()),mesh=(g,to)=>{const m=new THREE.Mesh(g,mat);m.userData.lent=true;m.castShadow=m.receiveShadow=true;to.add(m);return m},part=(p,...by)=>{const k=kit('garden sweep');wellSweep(k,p);return k.done().translate(...by)};
    this._hide();const G=this.rig=new THREE.Group();G.position.copy(C);G.rotation.y=this.turned;this.root.add(G);mesh(part('post',0,0,0),G);
    this.pole=new THREE.Group();this.pole.position.set(...POST,0);G.add(this.pole);mesh(part('pole',-POST[0],-POST[1],0),this.pole);
    this.pail=new THREE.Group();this.root.add(this.pail);mesh(part('bucket',-.02,-HANGS,0),this.pail);
    const b=kit('bucket bow');b.cord([[-.158,-.01,0],[-.115,.075,0],[0,BOW,0],[.115,.075,0],[.158,-.01,0]],.009,tones.hemp,16,5);this.bow=new THREE.Group();this.pail.add(this.bow);const bow=mesh(b.done(),this.bow);
    this.rope=mesh(rope(bow.geometry),this.root);this.rope.frustumCulled=false;
    this.water=new THREE.Mesh(new THREE.RingGeometry(.0001,1,44,1).rotateX(-Math.PI/2),inPail());this.pail.add(this.water);
    this.thread=new THREE.Mesh(tube(),new THREE.MeshStandardMaterial({color:0xa9bcc0,roughness:.08,metalness:0}));this.thread.frustumCulled=false;this.thread.visible=false;this.root.add(this.thread);
    this.O=V();this.B=V();this.H=V();this.tip=V();this.axis=V(Math.sin(yard?.rotation.y??2.356),0,Math.cos(yard?.rotation.y??2.356));this.yaw0=work.yaw;this.d=V(Math.sin(this.yaw0),0,Math.cos(this.yaw0));this.yawJar=Math.atan2(work.jar[0]-work.at[0],work.jar[2]-work.at[1]);
    this.travel=0;this.lean=0;this.head=this.yaw0;this.guide=1;this.onBow=this.onSide=0;this.load=0;this.on=0;this.off=null;this.update(0);
  }
  /** The garden's own pole and bucket are one mesh with the rest of the yard: for as long as he draws they are drawn into a point under the well. */
  _hide(){
    const A=this.yard?.geometry?.attributes.position;if(!A)return;const k=kit('garden sweep');wellSweep(k);const g=k.done().rotateY(-Math.PI/2),p=g.attributes.position,n=p.count,near=(i,j)=>Math.abs(A.getX(i)-p.getX(j))+Math.abs(A.getY(i)-p.getY(j))+Math.abs(A.getZ(i)-p.getZ(j))<1e-3;
    for(let i=0;i+n<=A.count;i++)if(near(i,0)&&near(i+1,1)&&near(i+(n>>1),n>>1)&&near(i+n-1,n-1)){this.kept=[i,[]];for(let j=i;j<i+n;j++){this.kept[1].push(A.getX(j),A.getY(j),A.getZ(j));A.setXYZ(j,0,-.5,0)}A.needsUpdate=true;break}
    g.dispose();
  }
  close(){super.close();const A=this.yard?.geometry?.attributes.position;if(this.kept){const [i,v]=this.kept;for(let j=0;j<v.length/3;j++)A.setXYZ(i+j,v[3*j],v[3*j+1],v[3*j+2]);A.needsUpdate=true;this.kept=null}}
  /** Rope from the end of the pole through his hands to the bow: the pole comes down as far as the rope asks for. */
  _pole(){
    const {tip,B,H,C,axis}=this,put=a=>{const c=Math.cos(a),s=Math.sin(a),x=POST[0]+ARM[0]*c-ARM[1]*s,y=POST[1]+ARM[0]*s+ARM[1]*c;return tip.copy(C).addScaledVector(axis,x).setY(C.y+y)},long=()=>this.guide>.001?tip.distanceTo(H)+H.distanceTo(B):tip.distanceTo(B);
    let lo=-1.1,hi=.03;for(let i=0;i<16;i++){const m=(lo+hi)/2;put(m);if(long()>ROPE)hi=m;else lo=m}put(lo);this.pole.rotation.z=lo;
  }
  update(dt){
    const w=this.work,p=this.man,{C,O,B,H,d}=this,t=w.stage==='pour'?w.in:-1,on=(a,b=T[a])=>t<0?0:go(t,b[0],b[1]),jar=w.jar,back=on('back'),s0=Math.sin(this.yaw0),c0=Math.cos(this.yaw0);
    this.travel=w.stage==='down'?DEEP*go(w.depth,0,1):t>=0?DEEP*(1-on('up')):0;
    this.onBow=on('bow')*(1-on('off'));this.onSide=on('side')*(1-on('off'));this.guide=1-this.onBow;
    // Over to the rim, up from there and round to the jar, tipped, and back over the rim to where it hangs.
    const rim=on('rim'),lift=on('lift'),l=[c0,-s0];this.head=this.yaw0+far(this.yawJar-this.yaw0)*lift*(1-back);d.set(Math.sin(this.head),0,Math.cos(this.head));
    const jx=Math.sin(this.yawJar),jz=Math.cos(this.yawJar),hang=_a.set(C.x-s0*.13,C.y+HANGS-this.travel,C.z-c0*.13),seat=_b.set(C.x-s0*.34+l[0]*.30,C.y+.70-FOOT+.004,C.z-c0*.34+l[1]*.30);
    const to=_e.set(jar[0]-jx*.17,jar[1]+.444+WELL.over+.155,jar[2]-jz*.17);
    O.copy(hang).lerp(seat,rim);O.y+=.06*Math.sin(Math.PI*rim);
    if(lift>0){const y=O.y;O.lerp(to,lift);O.y=mix(y,to.y,go(t,mix(...T.lift,.35),T.lift[1]))+.07*Math.sin(Math.PI*lift)}
    if(back>0){const y=O.y;O.lerp(hang,back);O.y=mix(y,hang.y,go(t,T.back[0],mix(...T.back,.55)))+.08*Math.sin(Math.PI*back)}
    this.lean=(1.12*on('tip')+.55*go(t,T.tip[1],T.run[1]))*(1-on('level'));
    if(!this.own&&p)this._town(p,t);
    this.pail.position.copy(O);this.pail.quaternion.setFromAxisAngle(Y,this.head).multiply(_q.setFromAxisAngle(X,this.lean));
    // The bow stays upright, toward the rope.
    this.bow.quaternion.setFromAxisAngle(X,-this.lean);B.copy(O);B.y+=BOW;
    H.set(C.x-s0*.22,C.y+HIGH-STROKE/2,C.z-c0*.22);H.x=mix(B.x,H.x,this.guide);H.z=mix(B.z,H.z,this.guide);H.y=Math.max(H.y,B.y+.05);
    this._pole();this._rope();this._wet(dt,t);if(this.own&&p)this.still(p);
  }
  /** Without a body of his own: the crowd's hands on the rope, then its movement for pouring. */
  _town(p,t){
    const w=this.work,act=w.stage==='up'?'standR':t<1.2&&t>=0||w.stage==='down'?'draw':t>T.off[0]?'standR':'pour';if(p.act!==act)this.g.cast.clip('lykos',act);if(act!=='pour')return;
    p.rate=0;p.time=at([[1.2,.3],[2.7,1.1],[3.2,2.3],[4,3.9],[4.5,5],[5.4,5.6]],t);const k=go(t,1.3,2.2)*(1-go(t,T.back[0],T.back[1]));crowdHas(this.g,p,_M2);_a.setFromMatrixPosition(_M2);_a.y+=.10;this.O.lerp(_a,k);
  }
  _rope(){
    const P=this.rope.geometry.attributes.position,N=this.rope.geometry.attributes.normal,{tip,H,B}=this,n=P.count/6-1;
    for(let i=0;i<=n;i++){const u=i/n*2;_h.copy(u<1?tip:H).lerp(u<1?H:B,u<1?u:u-1);if(this.guide<.001)_h.copy(tip).lerp(B,i/n);
      for(let j=0;j<6;j++){const a=j/6*2*Math.PI,c=Math.cos(a),s=Math.sin(a);P.setXYZ(i*6+j,_h.x+c*.011,_h.y,_h.z+s*.011);N.setXYZ(i*6+j,c,0,s)}}
    P.needsUpdate=N.needsUpdate=true;
  }
  /** Water in it, level whichever way it leans; and over its lip into the jar. */
  _wet(dt,t){
    const w=this.work,{water,thread,pail}=this,full=w.fill??0,run=t<0?0:go(t,T.run[0],mix(...T.run,.35+.65*full)),left=t>T.level[1]?0:full*(1-run);this.load=left;
    // Level, whichever way it leans: from under the lip back to the far wall, or to the foot once that is higher.
    const c=Math.cos(this.lean),s=Math.sin(this.lean),low=mix(.215,.062,left)*(1-go(this.lean,.1,1.05)),long=Math.min(.24/Math.max(.05,s),.30/Math.max(.05,c)),y=.018-low*c-s*long/2,z=.150+low*s-c*long/2;
    water.material.userData.time.value=w.t??0;water.visible=left>.03&&this.lean<1.5&&this.travel<DEEP*.8;water.quaternion.setFromAxisAngle(X,-this.lean);water.position.set(0,y,z);water.scale.set(Math.max(.072,Math.sqrt(Math.max(0,.0205-z*z)))*(1-.12*(1-left)*c),1,long/2*(1-.10*(1-left)*c));
    const runs=run>0&&run<1&&full>.05;if(runs){this.on+=dt;this.off=null}else if(this.on&&this.off===null)this.off=0;if(this.off!==null)this.off+=dt;
    const lip=this.lip??=V();if(runs)lip.set(0,.02,WIDE-.008).applyQuaternion(pail.quaternion).add(pail.position);
    const drop=Math.max(.02,lip.y-(w.jar[1]+.40)),fall=Math.sqrt(2*drop/9.81),from=Math.min(fall,this.off??0),to=Math.min(fall,this.on);thread.visible=this.on>0&&to>from+.004;
    if(thread.visible)strand(thread,{lip,out:this.d,speed:.34,drop,from,to,on:this.on,thick:.0105,weak:.55+.45*Math.min(1,left*3)});else if(!runs&&t<T.run[0]){this.on=0;this.off=null}
  }
  body(pose){
    const t=this.work.stage==='pour'?this.work.in:-1,k=this.onBow*(1-go(t,T.back[0],T.back[1])),pull=this.travel>0&&this.work.stage==='down'?1:0;this.pulls=mix(this.pulls??0,pull,.12);
    bow(pose,{down:mix(.03+.03*this.pulls,.10,k),back:mix(.05,.08,k),over:mix(.44+.08*this.pulls,.56,k)});
  }
  hands(pose,m){
    const turn=far(this.head-m.yaw),in_=(v,o)=>m.toLocal(v,o),round=v=>v.applyAxisAngle(Y,turn),phase=this.travel/STROKE;
    for(const [i,side,x] of [[0,'R',-1],[1,'L',1]]){
      // Hand over hand on the rope: one holds and goes with it, the other reaches up along it.
      const q=((phase+i)/2)%1,holds=q<.5,y=HIGH-STROKE*(holds?2*q:2-2*q),loose=holds?0:Math.sin(Math.PI*(2*q-1)),k=i?this.onSide:this.onBow,goal=V();
      const {tip,H,B,C}=this,Y0=C.y+y,line=Y0>H.y?[H,tip]:[B,H],u=Math.max(0,Math.min(1,(Y0-line[0].y)/Math.max(.01,line[1].y-line[0].y)));in_(_h.copy(line[0]).lerp(line[1],u),goal);goal.x+=x*(.004+.05*loose);goal.z-=.03*loose;
      const f=V(-x*.55,-.12,.80),th=V(0,1,-.12),el=V(x*.9,-.75,-.15);
      if(k>0){
        const g2=V(),f2=V(),t2=V();
        if(i){g2.set(.152,-.205,-.03).applyQuaternion(this.pail.quaternion).add(this.O);g2.copy(m.toLocal(g2,V()));round(f2.set(-.16,-.30,.93).applyAxisAngle(X,this.lean*.55));round(t2.set(-.25,.95,.15))}
        else{g2.copy(m.toLocal(_h.copy(this.B),V()));g2.y+=.004;round(f2.set(.10,-.35,.93));round(t2.set(1,0,.10))}
        goal.lerp(g2,k);goal.z-=.05*Math.sin(Math.PI*k);f.lerp(f2,k).normalize();th.lerp(t2,k).normalize();el.lerp(i?V(.9,-.7,-.3):V(-.95,-.45,-.25),k);
      }
      hand(pose,side,1,goal,f,th,el,()=>{const open=Math.max(loose,Math.sin(Math.PI*k));if(open>.35)pose.grip(side,.30);else if(i&&k>.6)pose.grip(side,.42);else pose.clasp(side,.011)});
    }
  }
}
const _M2=new Matrix4();
/** An empty rope of 25 rings with everything the material of its neighbour asks for. */
function rope(like){
  const g=new THREE.BufferGeometry(),n=25,q=like.attributes,ix=[];for(let i=0;i<n-1;i++)for(let j=0;j<6;j++){const a=i*6+j,b=i*6+(j+1)%6;ix.push(a,b,a+6,b,b+6,a+6)}
  for(const [name,a] of Object.entries(q)){const v=new Float32Array(n*6*a.itemSize);if(!['position','normal'].includes(name))for(let i=0;i<n*6;i++)for(let k=0;k<a.itemSize;k++)v[i*a.itemSize+k]=a.array[k];g.setAttribute(name,new THREE.BufferAttribute(v,a.itemSize))}
  g.setIndex(ix);return g;
}

// ---- the winnowing ----
/** Seconds: his hands to it, up with it. After a throw: back in his hands, then the next out of the heap. */
const L={reach:[.85,1.55],up:[1.55,2.65],scoop:[1.05,1.45,1.70,2.25]};
export const LIFTED=L.up[1],AGAIN=L.scoop[3]+.1;
const HOLD=V(0,1.01,.37),HEAP=V(0,.40,.72),HALF=.11;
/** Where his palms lie on the weave, under the rim: from the ground up, through every throw and back into the heap the same place. And how far his arms go. */
const PALM=V(.212,.045,-.012),ARMS=.525;
export class Basket extends Tool{
  constructor(work){
    super(work);const g=work.goods??=goodsMaterial(),m=this.mesh=new THREE.Mesh(load('both','winnow'),g),b=this.barley=new THREE.Mesh(load('both','barley'),g);for(const o of [m,b]){o.userData.own=false;o.castShadow=o.receiveShadow=true}m.add(b);this.root.add(m);
    this.t=0;this.thrown=-1;this.full=1;const [x,z]=work.at,s=Math.sin(work.yaw),c=Math.cos(work.yaw),gx=x+s*.44,gz=z+c*.44;this.stand=V(gx,work.story.cast.ground(gx,gz)+HALF+.004,gz);
    this.P=V();this.Q=new Quaternion();this.a=this.r=this.own?0:1;this.over=this.down=this.lean=0;m.position.copy(this.stand);m.rotation.y=work.yaw;this.update(0);
  }
  /** What he looks at: the far rim, not his own feet. */
  sees(out){const p=this.mesh.position,y=this.work.yaw;return out.set(p.x+Math.sin(y)*.33,p.y,p.z+Math.cos(y)*.33)}
  get ready(){return !this.own||this.t>LIFTED}
  throw(){this.thrown=0}
  update(dt){
    const p=this.man;if(!p)return;this.t+=dt;if(this.thrown>=0)this.thrown+=dt;const u=this.thrown,S=L.scoop;
    // Barley and chaff leave it at the top of the throw; the next lot comes out of the heap.
    this.full=u<0?1:u<S[2]?1-go(u,.42,.60):go(u,S[1],S[2]);
    if(!this.own){p.rate=0;if(p.act!=='tip')this.g.cast.clip('lykos','tip');p.mix=0;p.time=u<0?.3:at([[0,.7],[.5,2.3],[.8,2.9],[1.4,4.9],[1.6,5.9]],u);crowdHas(this.g,p,_M2);_M2.decompose(this.mesh.position,this.mesh.quaternion,_s);if(u>S[3])this.thrown=-1;return this._fill()}
    this.still(p);const k=this.a=go(this.t,...L.reach),r=this.r=go(this.t,...L.up),scoop=u<0?0:go(u,S[0],S[1])*(1-go(u,S[2],S[3]));this.watch=this.t<LIFTED||u>=0;
    const P=this.P.copy(HOLD);let lean=0;
    // Down a little, up with a jerk, the far rim last; and caught.
    if(u>=0&&u<S[0]){const dip=go(u,0,.28)*(1-go(u,.28,.50)),toss=go(u,.28,.52)*(1-go(u,.55,1.0));P.y+=-.10*dip+.20*toss;P.z+=.07*toss;lean=-.12*dip+.42*toss}
    P.lerp(HEAP,scoop);lean+=1.02*scoop*(1-.55*(u<0?0:go(u,S[1],S[2])));this.lean=lean;this.over=Math.max(1.02*k*(1-r),1.08*scoop);this.down=Math.max(.40*k*(1-r),.27*scoop);if(u>S[3])this.thrown=-1;
    // On the ground it stands as still as a stone; from there it comes up past his knees.
    const m=this.g.hero.motion;m.toWorld(P.x,P.z,_a);_a.y=m.y+m.scale*P.y;const G=this.mesh.position.copy(this.stand).lerp(_a,r);if(r>0&&r<1){const o=.10*Math.sin(Math.PI*r);G.x+=Math.sin(m.yaw)*o;G.z+=Math.cos(m.yaw)*o}
    this.mesh.quaternion.setFromAxisAngle(Y,this.work.yaw).multiply(this.Q.setFromAxisAngle(X,lean));this._fill();
  }
  _fill(){this.barley.position.y=mix(-.085,.078,this.full);this.barley.scale.set(mix(.84,1,this.full),1,mix(.84,1,this.full));this.barley.visible=this.full>.06}
  /** Where the palm of one side lies on it, as he sees it himself. */
  _palm(x,m){_h.set(x*PALM.x,PALM.y,PALM.z).applyQuaternion(this.mesh.quaternion).add(this.mesh.position);return m.toLocal(_h,V())}
  body(pose,m){
    bow(pose,{down:this.down,back:.10*this.over,over:.04+this.over});
    // What his arms are too short by, his back and his knees give: else they would be drawn along the weave.
    for(let i=0;i<3;i++){let far=0;for(const [s,x] of [['L',1],['R',-1]])far=Math.max(far,this._palm(x,m).distanceTo(pose.P(s+'_UpperArm'))-ARMS);if(far<.003)break;far*=this.a;bow(pose,{down:.45*far,over:1.1*far})}
  }
  hands(pose,m){
    const {a,r}=this,turn=this.work.yaw-m.yaw;
    for(const [side,x] of [['L',1],['R',-1]]){
      const goal=this._palm(x,m);
      const f=V(-x*.25,-.74,.62).lerp(_a.set(-x*.35,-.30,.88),r).applyAxisAngle(X,this.lean*.7).applyAxisAngle(Y,turn),th=V(-x*.1,.25,.95).lerp(_a.set(-x*.1,.90,.10),r),el=V(x*.8,-.2,-.5).lerp(_a.set(x,-.6,-.4),r);
      hand(pose,side,a,goal,f.normalize(),th.normalize(),el,.45);
    }
  }
}

// ---- the wood on the stump ----
/** Seconds of one armful: his hands are on it; it is off the pile; it lies beside him; his hands are back. */
const W={on:.34,up:.70,down:1.15,back:1.55},ROUND=1.18;
export const LAID=1.3;
export class Armful extends Tool{
  /** pile: the group of the brushwood, one mesh for each armful, the top one first (story-props.js). shoot: what is under the earth. */
  constructor(work,pile,shoot){
    super(work);this.pile=pile;this.shoot=shoot;this.t=9;this.n=-1;this.found=9;this.k=this.twist=this.rise=0;const {at,yaw,eye}=work,e=[eye[0]-at[0],eye[2]-at[1]];
    // On the side away from the lens, so that nothing lies in front of what he finds.
    this.side=e[0]*Math.cos(yaw)-e[1]*Math.sin(yaw)>0?-1:1;this.at=V(at[0],work.y,at[1]);this.held=[V(),V()];
  }
  lift(n){this.n=n;this.t=0;if(this.pile)this.pile.aside=true}
  find(){this.found=0}
  update(dt){
    this.t+=dt;this.found+=dt;const {t,n,pile}=this,o=pile?.layers3?.[n],round=this.phi=this.side*ROUND*go(t,W.on+.14,W.down-.05),lies=[-.31,-.11,.09][n]??0,h=this.rise=.24*go(t,W.on,W.up)*(1-go(t,W.up,W.down))+lies*go(t,W.up,W.down);
    this.k=go(t,0,W.on)*(1-go(t,W.down,W.back));this.twist=round*(1-go(t,W.down,W.back));this.watch=true;
    if(o&&t<W.back+1){const G=pile.position,p=_a.copy(G).sub(this.at).applyAxisAngle(Y,round).add(this.at).sub(G);p.y=h;o.position.copy(p.applyAxisAngle(Y,-pile.rotation.y));o.rotation.y=round}
    if(this.found>.55&&this.found<9)this.shoot.visible=true;
  }
  body(pose){
    const up=go(this.t,W.on,W.up)*(1-go(this.t,W.down,W.back));if(up>0)bow(pose,{over:-.34*up*(1-.6*go(this.t,W.up,W.down))});
    if(this.twist)for(const n of ['Spine1','Spine2'])pose.bend(n,Y,this.twist*.30);
  }
  hands(pose,m){
    const {k,phi,rise,n}=this;
    if(k>0)for(const [side,x] of [['L',1],['R',-1]]){
      const g=V(x*.23,.47-.13*n,.60).applyAxisAngle(Y,phi);g.y=Math.max(.12,g.y+rise);const c=pose.hold(side,V()),d=V(-x*.45,-.35,.85).applyAxisAngle(Y,phi),th=V(-x*.2,.9,.35).applyAxisAngle(Y,phi),el=V(x*.9,-.1,-.3).applyAxisAngle(Y,phi*.6);
      pose.reach(side,c.lerp(g,k),{elbow:el,fingers:d,thumb:th,turn:k});pose.grip(side,.25+.5*go(k,.6,1));
    }
    // Under his thumb, something soft: the hand on that side goes there, and stays beside it.
    const u=this.found<9?go(this.found,0,.55):0;if(u>0){
      const s=this.shoot.position,g=m.toLocal(_h.copy(s).setY(s.y+.05),V()),side=g.x>0?'L':'R',x=g.x>0?1:-1,off=go(this.found,.75,1.5);g.x+=-x*.075*off;g.z-=.05*off;g.y+=.012*off;
      pose.reach(side,pose.hold(side,V()).lerp(g,u),{elbow:V(x,.1,-.3),fingers:V(x*.45,-.35,.8),thumb:V(-x*.5,.3,.8),turn:u});pose.grip(side,.30);
    }
  }
}
