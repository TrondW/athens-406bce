// Lykos when he is not going anywhere. A man who stands is never still and never
// does the same thing twice over: his weight is on one leg, the hip over it is the
// higher one and the shoulder above it the lower, after a while he changes legs and
// sets the free foot down somewhere else; he breathes, he looks at this and that, and
// now and then his hands find something to do (hero-gestures.js, those with `idle`).
// Under it lies a recording of a man standing, talking, listening (Rocketbox, MIT), cut
// into pieces that are put together anew each time.
//
// Stand.on(motion, {hero}) takes the place of motion.idle, .talk and .listen, which
// hero-motion.js reads for every picture, and tells it where the feet stand (motion.standing). On a flight, out of
// breath, or with the key still down he stands as hero-motion.js has him: nothing is shifted there. motion.stand
// is then this: .breath -1 to 1 for the cloth and the face, .ask() for a stance somebody needs.
import {Quaternion,Vector3} from 'three';
import {axes} from './hero-pose.js';
import {Spring,clamp,mix,smooth,wrap} from './hero-gait.js';
import {HABITS,gestures,fits} from './hero-gestures.js';
import {Ease} from './hero-ease.js';

const {X,Y,Z}=axes,TAU=Math.PI*2,D=Math.PI/180;
const UPPER=['Spine1','Spine2','Neck','Head','L_Clavicle','L_UpperArm','L_Forearm','L_Hand','R_Clavicle','R_UpperArm','R_Forearm','R_Hand'];
const TOE=.13,WIDE=.105,STANDS=.88; // m, the hips of a standing man
// What is looked at in the recordings, seconds from and to. hand: which one speaks.
const TALK=[[.2,3.9,'R'],[6.6,10.2,'B'],[12.2,15.2,'R'],[22.1,24.1,'L'],[24.4,28.4,'B'],[31.2,33.3,'R']];
const CALM={talk:[[16.2,21.4]],listen:[[.2,3.0],[6.2,9.3],[11.2,13.0],[15.1,20.3],[21.4,26.8],[28.2,30.2]],idle:[[.1,3.6],[3.8,7.4],[9.4,11.5]]};
const AT_FACE=/^(brow|shade|stubble|nape)$/; // gestures of hero-gestures.js with a hand at his head
/** Seconds he stands before the weight goes on one leg, and between two changes. */
export const SETTLES=1.0,CHANGE=[7,17];

const random=seed=>()=>{seed=seed+0x6D2B79F5|0;let t=Math.imul(seed^seed>>>15,1|seed);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296};
const q=new Quaternion(),q2=new Quaternion(),v=new Vector3(),one=new Quaternion();

/** Pieces of one recording, one after the other, each led over into the next. */
class Cuts{
  constructor(read,joints,n,first){this.read=read;this.joints=joints;this.a=Array.from({length:n},()=>new Quaternion());this.b=Array.from({length:n},()=>new Quaternion());this.first=first;this.now=this.old=null;this.fade=1}
  /** from, to: seconds of the recording; over: seconds until it is all there. */
  go(piece,over=.5,rate=1){if(this.fade<1&&this.old)this.fade=Math.max(this.fade,.6);this.old=this.now;this.now={t:piece[0],end:piece[1],rate,piece};this.fade=this.old?0:1;this.over=over;}
  get done(){return !this.now||this.now.t>=this.now.end}
  step(dt){for(const c of [this.now,this.old])if(c)c.t=Math.min(c.end+.6,c.t+dt*c.rate);this.fade=Math.min(1,this.fade+dt/(this.over||.5))}
  /** Adds what it shows to the joints of out: only what differs from the way he stands at the beginning of every recording. */
  add(out,share,slope=1){
    if(!this.now||share<.002)return;this.read(this.now.t,this.a);const f=smooth(this.fade),two=this.old&&f<.999;if(two)this.read(this.old.t,this.b);
    for(const i of this.joints){const a=this.a[i];if(two)a.copy(q.copy(this.b[i]).slerp(a,f));q.copy(this.first[i]).invert().multiply(a);out[i].q.multiply(q2.copy(one).slerp(q,this.slopes?.includes(i)?share*slope:share))}
  }
}

export class Stand{
  static on(motion,o={}){return motion.stand??=new Stand(motion,o)}
  constructor(m,{hero=null,seed=406}={}){
    this.m=m;this.hero=hero;this.rand=random(seed);const {pose}=m,n=pose.n;this.still={idle:m.idle,talk:m.talk,listen:m.listen};
    this.first=pose.list.map(()=>new Quaternion());m.idle(0,this.first);this.last=this.first.map(a=>a.clone());
    this.upper=UPPER.map(k=>pose.at[k]);const cut=k=>this.still[k]&&Object.assign(new Cuts(this.still[k],this.upper,n,this.first),{slopes:[pose.at.L_Clavicle,pose.at.R_Clavicle]});this.calm=cut('listen')??cut('idle');this.speech=cut('talk');this.heard=cut('listen');
    for(const k of ['side','ease','hipX','hipZ','yawTo','nod','tilt','chest','dip','lift','over'])this[k]=new Spring();
    this.time=null;this.t=0;this.quiet=0;this.carry=1;this.changes=9;this.spots=null;this.base={x:0,z:0};this.asked=null;this.wish=[0,0,0];this.looks=2.5;this.air=0;this.breath=0;this.rate=14/60;this.deep=1;this.breathed=0;
    this.recent=[];this.next=5;this.said=null;this.ease_=new Ease(pose);
    const read=f=>{const r=(time,out)=>f.call(this,time,out);r.pelvis=[0,.89,0];return r};
    m.idle=read(this._idle);if(m.talk)m.talk=read(this._talk);if(m.listen)m.listen=read(this._listen);
    m.standing={foot:f=>this._foot(f)};
    const place=m.place.bind(m);m.place=(...a)=>{this.reset();place(...a)};
  }
  /** Put somewhere else. */
  reset(){this.spots=null;this.asked=null;this.quiet=0;this.ease_.forget();for(const k of ['side','ease','hipX','hipZ','yawTo','nod','tilt','chest','dip','lift','over'])this[k].set();this.wish=[0,0,0]}

  /** On a wall, a ladder, a bed: whoever draws him there wants him upright and quiet, and soon: a shoulder that still hangs is too near the hand it leans on. */
  away(){this.quiet=-.4;this.off=true;this.spots=null;this.asked=null}

  // ---- the feet ----
  /** Where this foot stands: a place of its own, seen from where he stopped. */
  _foot(f){
    const s=this.spots?.[f.side],{m}=this;if(!s||m.moving||m.crouch>.05||Math.abs(m.toTurn??0)>.35)return;
    m.toWorld(s.x,s.z,f.goal);f.goal.x+=this.base.x;f.goal.z+=this.base.z;f.goalYaw=m.yaw+s.yaw+clamp(m.toTurn??0,-.62,.62);
  }
  /** Sets it down there now, in `took` seconds. */
  _step(side,spot,took=.46,lift=.024){
    const {m}=this,f=m.feet[side==='L'?0:1],o=m.feet[side==='L'?1:0];if(!this._fits(spot))return true;this.spots[side]=spot;if(f.mode!=='lock'||o.mode==='step')return false;
    m._stand(f);if(Math.hypot(f.goal.x-f.P.x,f.goal.z-f.P.z)<.012*m.scale&&Math.abs(wrap(f.goalYaw-f.yaw))<.06)return true;m._pick(f);f.took=took;f.lift=lift;return true;
  }
  /** Is there level floor under the whole sole, on the height he stands on? On the tread of a flight there is for one place and not for the next. */
  _fits({x,z,yaw}){
    const {m}=this,on=this.hero?.walker,s=Math.sin(yaw),c=Math.cos(yaw);if(!on?._groundYAt)return true;
    for(const d of [-.065,.12,.20]){const p=m.toWorld(x+d*s,z+d*c,v);if(Math.abs(on._groundYAt(p.x+this.base.x,p.z+this.base.z)-m.y)>.05)return false}return true;
  }
  /** The places as they are now, so that nothing moves by being asked about. */
  _here(){
    const {m}=this,k=m.scale;this.base.x=m.rest.x;this.base.z=m.rest.z;this.spots={};
    for(const f of m.feet){const p=m.toLocal(v.set((f.mode==='step'?f.goal:f.P).x-this.base.x,m.y,(f.mode==='step'?f.goal:f.P).z-this.base.z),v);void k;this.spots[f.side]={x:clamp(f.sign*p.x,.07,.19)*f.sign,z:clamp(p.z,-.14,.15),yaw:clamp(wrap(f.yaw-m.yaw),-.45,.45)}}
  }
  /** A place for the free foot, seen from the one that carries. */
  _spot(free){
    const r=this.rand,c=this.spots[free>0?'R':'L'],how=r(),fore=how<.55?mix(.055,.115,r()):how<.8?mix(-.035,.03,r()):mix(-.09,-.05,r());
    return {x:free*clamp(free*c.x+mix(.215,.275,r()),.10,.185),z:clamp(c.z+fore,-.10,.115),yaw:free*(how<.8?mix(.24,.44,r()):mix(.30,.48,r()))};
  }
  /**
   * A gesture needs him to stand in a certain way: {L:{x,z,yaw}, R:…}, metres of the body, seen from where he stands,
   * yaw: how far the toes point outward; and carry 1 left, -1 right, 0 on both. It ends with free().
   */
  ask(spots,{carry=0,took=.34}={}){if(this.m.moving||this.m.stance?.flight)return;if(!this.spots)this._here();this.asked={carry};for(const [side,o] of [['L',1],['R',-1]])if(spots[side])this._step(side,{...spots[side],yaw:o*spots[side].yaw},took,.035)}
  free(){if(!this.asked)return;this.asked=null;this.changes=.25;this.settle=true}

  // ---- time goes on ----
  _step1(time){
    const {m}=this;if(this.time===null||time<this.time)this.time=time;const dt=Math.min(.1,time-this.time);this.time=time;if(!(dt>0))return;this.t+=dt;this.dt_=dt;
    const {hero,rand}=this;
    // Who is down at the ground, or has both hands in the water, and is told to go: he goes. The gesture is over at once and he gets up out of it.
{const g=hero?.gesture,how=g&&gestures[m.act];if(g&&(g.idle||how?.halts&&how.draw===g.draw)&&!hero.locked&&(hero.aim!=null||m.airTime>0||m.crouch>.2)){hero.gesture=null;m.gesture=null;m.goal=null;this.free()}}
    // What hero-motion.js is doing with him: on a flight it has places for his feet itself, and out of breath it bends him down.
    const {flight=false,spent:stoops=0}=m.stance??{},own=flight||stoops>.05||!!hero&&hero.aim!=null;
    const still=!m.moving&&!m.move&&!(m.air>.05)&&m.crouch<.05&&m.speed<.1&&Math.abs(m.toTurn??0)<.5&&!hero?.swim?.on&&!hero?.bed,talks=m.talking>.05;
    this.quiet=still?this.quiet+dt:0;
    if(!still||own){if(this.spots){this.spots=null;this.asked=null}this.settle=false}
    // ---- weight ----
    if(this.quiet>SETTLES&&!own&&!this.spots&&Math.abs(m.toTurn??0)<.1&&m.feet.every(f=>f.mode==='lock')){
      this._here();const [L,R]=m.feet.map(f=>this.spots[f.side].z);this.carry=Math.abs(L-R)>.04?(L<R?1:-1):rand()<.5?1:-1;this.changes=mix(...CHANGE,rand());this._step(this.carry>0?'R':'L',this._spot(-this.carry));
    }else if(this.spots&&!this.asked&&(this.changes-=dt)<0&&!hero?.gesture?.steady){this.changes=mix(...CHANGE,rand())*(talks?.6:1);if(!this.settle)this.carry=-this.carry;this.settle=false;this.turnover=true}
    // The foot that is free now is set down anew once the weight has left it.
    // Who has gone off meanwhile stands nowhere: there is no foot to set down, and no place to measure it from.
    if(!this.spots)this.turnover=false;
    if(this.turnover&&this.side.x*this.carry>.25){const free=this.carry>0?'R':'L';if(this._step(free,this._spot(-this.carry),mix(.42,.58,rand()),mix(.014,.03,rand())))this.turnover=false}
    const on=this.spots?1:0,c=this.asked?this.asked.carry:this.carry,off=this.off;this.off=false;(this.wall??=new Spring()).to(off?1:0,off?14:5,dt);
    this.ease.to(on*(this.asked?.35:1),on?2.6:off?14:7,dt);this.side.to(on*c,this.asked?6:off?14:3.4,dt);
    const s=this.spots,at=s?mix((s.L.x+s.R.x)/2,s[c>=0?'L':'R'].x-Math.sign(c||1)*mix(.040,.026,this.lax??1),Math.abs(c)):0,far=s?mix((s.L.z+s.R.z)/2+.005,s[c>=0?'L':'R'].z*.62+(s.L.z+s.R.z)*.19+.012,Math.abs(c)):0;
    this.hipX.to(at,this.asked?6:3.4,dt);this.hipZ.to(clamp(far,-.09,.09),this.asked?6:3.4,dt);
    if(s){const S=Math.sin(m.yaw)*m.scale,C=Math.cos(m.yaw)*m.scale;m.rest.x=this.base.x+S*this.hipZ.x;m.rest.z=this.base.z+C*this.hipZ.x}
    // ---- breath: a third of the time in, two thirds out, no two alike ----
    const spent=m.effort??0,go=clamp(m.speed/3);this.tired=Math.max(spent,(this.tired??0)-dt/25);
    this.rate+=((14+5*go+24*this.tired)/60-this.rate)*(1-Math.exp(-dt*1.5));this._air(this.air+this.rate*dt);
    // ---- the eyes find something ----
    if((this.looks-=dt)<0){
      const near=talks||!!hero?.talks?.length,a=near?.16:1;this.looks=near?mix(1.6,4,rand()):mix(1.7,5.5,rand());const r=rand();
      this.wish=r<.30?[0,0,0]:[(rand()<.5?-1:1)*mix(.10,.52,rand())*a,mix(-.13,.12,rand())*a,mix(-.07,.07,rand())];
    }
    const calm=clamp(1-Math.abs(m.look?.[0]??0)/.9)*(hero?.gesture&&!talks?.25:1);this.yawTo.to(this.wish[0]*on*calm,off?14:5.5,dt);this.nod.to(this.wish[1]*on*calm,5,dt);this.tilt.to(this.wish[2]*on,off?14:2.4,dt);this.chest.to(this.wish[0]*on*calm,off?14:2.0,dt);
    // ---- the recordings ----
    if(this.calm.done){const l=CALM.listen;let p;do p=l[Math.floor(rand()*l.length)];while(p===this.calm.now?.piece);this.calm.go(p,1.3,mix(.85,1.1,rand()))}
    this.calm.step(dt);this._words(dt,talks);this._alone(dt,still&&!(stoops>.05)&&!(hero?.aim!=null));
  }
  /** A new line, a new movement of the hands: none of the last three. */
  _words(dt,talks){
    const {m,hero,rand}=this,line=hero?hero.gesture:m.talking>.05?m.act:null,act=m.act;
    if(!talks&&!(line&&/talk|listen/.test(act??''))){this.said=null;this.speech&&(this.speech.wait=0);return}
    const fresh=line&&line!==this.said;if(fresh){this.said=line}
    if(act==='listen'){
      const h=this.heard;if(h){if(h.done){const l=CALM.listen;let p;do p=l[Math.floor(rand()*l.length)];while(p===h.now?.piece);h.go(p,.9)}h.step(dt)}
    }else if(this.speech){
      const c=this.speech;
      if(fresh||c.done&&(c.wait=(c.wait??0)-dt)<0){
        this.used??=[];let p;do p=TALK[Math.floor(rand()*TALK.length)];while(this.used.includes(p));this.used.push(p);if(this.used.length>3)this.used.shift();
        const late=rand()*.35;c.go([p[0]+late,p[1]],.38,mix(1,1.18,rand()));c.wait=mix(.15,.9,rand());this.hand=p[2];
      }
      c.step(dt);
    }
  }
  /** Left standing, his hands find something to do: none of it twice within a minute. */
  _alone(dt,still){
    const {hero:h,rand,m}=this;for(const r of this.recent)r.t+=dt;if(!h?.walker)return;h.waits=99; // hero.js has a plainer round of three; this one takes its place
    // While he says something no hand is at his face: none goes up, and one that is there goes down.
    const says=(h.body?.face?.act?.speaking??0)>0,g=h.gesture;if(says&&g?.idle&&AT_FACE.test(g.name)&&!g.ends){g.ends=Math.min(g.time,g.t+.6);g.falls=!!gestures[g.name].down&&g.t>1}
    const led=h.horse?.state==='led',free=still&&!h.doorReach&&!h.practice?.weight&&!h.inspection&&!says&&!h.horse?.ridden&&!h.horse?.busy&&!h.bed&&!h.gesture&&!h.held&&!h.locked&&!h.vault&&!h.swim?.on&&!h.talks?.length&&m.talking<.05&&h.walker._isGrounded&&this.quiet>1;
    if(!free){if(!still||h.locked||h.inspection)this.next=Math.max(this.next,mix(3.5,5.5,.5));return}
    if((this.next-=dt)>0)return;
    const hour=h.walker.engine?.dateSpec?.localSolarHour??9,on=h.body?.wardrobe?.on??{},scene={hour,sun:!h.indoors&&hour>7&&hour<17.5,hot:!h.indoors&&hour>11&&hour<15.5,led,on,carry:this.carry,keeps:!!(m.pose.Lhand.holds||m.pose.Lhand.lent),holds:!!m.pose.Lhand.holds};
    this.recent=this.recent.filter(r=>r.t<62);const may=HABITS.filter(n=>(!h.embodied||['about','belt','hip','wrist','dust'].includes(n))&&gestures[n]&&fits(n,scene)&&!this.recent.some(r=>r.n===n));
    if(!may.length){this.next=3;return}
    let sum=0;for(const n of may)sum+=gestures[n].often??1;let x=rand()*sum,name=may[0];for(const n of may)if((x-=gestures[n].often??1)<=0){name=n;break}
    // Either hand has its turn; on the hip it is the one over the leg that carries.
    // Under the mantle the left one has the cloth and the staff, and is not called away for a scratch.
    const left=!scene.keeps&&gestures[name+'L']&&(name==='hip'?this.carry>0:rand()<.5)?name+'L':name,time=h.play(left);if(!time)return;h.gesture.idle=true;h.gesture.name=name;h.gesture.steady=!!gestures[name].steady;this.recent.push({n:name,t:-time});this.next=mix(4,9,rand());
  }

  // ---- how he stands now ----
  _idle(time,out){
    this._step1(time);const {m,first}=this,{pose}=m,l=pose.list,k=this.side.x,E=this.ease.x,P=l[pose.at.Pelvis];
    for(let i=1;i<l.length;i++)l[i].q.copy(first[i]);P.p.copy(P.p0);this.calm.add(l,.75*(1-(this.wall?.x??0)),.3);pose.refresh();this._level(.8,.7);
    // A slow swaying about the ankles, which nobody can help.
    const t=this.t,sway=E*(.0032*Math.sin(t*1.31)+.0021*Math.sin(t*2.17+1.3)+.0016*Math.sin(t*.53+.4)),fore=E*(.006*Math.sin(t*.83+2)+.004*Math.sin(t*1.57));
    // The hip over the leg that carries is the higher, the shoulder over it the lower; the free hip comes forward.
    // With his hands at something he stands quieter: they are measured from a hip that is not so far out.
    const busy=m.gesture&&!/^(talk|listen)$/.test(m.act??'')?1:0;this.lax=(this.lax??1)+((1-busy)-(this.lax??1))*(1-Math.exp(-9*(this.dt_??.016)));const lax=this.lax;
    const roll=mix(6.6,8.8,lax)*D*k-2.1*D*E,turn=mix(.075,.10,lax)*k;
    if(E>.001||Math.abs(k)>.001){
      pose.bend('Pelvis',Z,roll);pose.bend('Pelvis',Y,turn);
      const back=-(roll+mix(4.6,6.4,lax)*D*k);pose.bend('Spine1',Z,back*.56);pose.bend('Spine2',Z,back*.44);pose.bend('Spine1',Y,-turn*.8);pose.bend('Spine2',Y,-turn*.5);
      // He lets his back go a little: the belly forward, the breast behind it.
      pose.bend('Spine1',X,-.030*E+fore);pose.bend('Spine2',X,.045*E);pose.bend('Neck',Z,(mix(4,5.2,lax)*D*k)*.6);pose.bend('Head',Z,(4.0*D*k)*.25+this.tilt.x);
      // The arms hang straight down from shoulders that slope, the elbow on the free side a little more bent.
      const s=mix(4,5,lax)*D*k;pose.bend('L_UpperArm',Z,s*.8-.035*E);pose.bend('R_UpperArm',Z,s*.8+.035*E);pose.bend('L_UpperArm',X,(.05-.05*k)*E);pose.bend('R_UpperArm',X,(.05+.05*k)*E);
      pose.bend('L_Forearm',X,-(.13-.07*k)*E);pose.bend('R_Forearm',X,-(.13+.07*k)*E);
    }
    // The eyes first, then the head, then a little of the chest.
    const y=this.yawTo.x,c=this.chest.x;if(Math.abs(y)+Math.abs(c)+Math.abs(this.nod.x)>.001){pose.bend('Spine1',Y,c*.10);pose.bend('Spine2',Y,c*.14);pose.bend('Neck',Y,y*.38);pose.bend('Head',Y,y*.50);pose.bend('Neck',X,this.nod.x*.4);pose.bend('Head',X,this.nod.x*.6)}
    for(let i=0;i<out.length;i++){out[i].copy(l[i].q);this.last[i].copy(l[i].q)}
    const r=m.idle.pelvis;r[0]=mix(0,this.hipX.x,Math.min(1,E*1.1))+sway;r[1]=.8945-.0055*E-.012*E*(1-Math.min(1,k*k));r[2]=0;
  }
  /** The men in the recordings looked at the floor and laid their heads on their shoulders; he looks at whom he speaks to. */
  _level(pitch,roll){
    const {pose}=this.m,b=pose.list[pose.at.Head];q.copy(b.Q).multiply(q2.copy(b.Q0).invert());
    v.set(0,0,1).applyQuaternion(q);const down=-Math.asin(clamp(v.y,-1,1))-.035,yaw=Math.atan2(v.x,v.z);v.set(1,0,0).applyQuaternion(q);const lies=Math.asin(clamp(v.y,-1,1));
    for(const [n,k] of [['Neck',.45],['Head',.55]]){pose.bend(n,v.set(Math.cos(yaw),0,-Math.sin(yaw)),-down*pitch*k);pose.bend(n,v.set(Math.sin(yaw),0,Math.cos(yaw)),-lies*roll*k)}
  }
  _over(out,cuts,share,more){
    const {pose}=this.m,l=pose.list;for(let i=1;i<l.length;i++)l[i].q.copy(this.last[i]);l[pose.at.Pelvis].p.copy(l[pose.at.Pelvis].p0);cuts?.add(l,share);pose.refresh();this._level(.6,.62);more(pose);for(let i=0;i<out.length;i++)out[i].copy(l[i].q);
  }
  _talk(time,out){
    const c=this.speech;this._over(out,c,.45,p=>{ // the recorded man only sways here; the hands are hero-hands-talk.js
      if(!c?.now)return;const n=c.now,u=clamp((n.t-n.piece[0])/(n.end-n.piece[0])),go=smooth(u,0,.16)*(1-smooth(u,.80,1)),s=this.hand==='R'?-1:this.hand==='L'?1:0,beat=Math.sin(this.t*TAU*.9)*.012*go;
      // The breast and the head go with what he says.
      p.bend('Spine2',X,.03*go+beat);p.bend('Head',X,-.03*go+beat*1.6);p.bend('Head',Z,s*.035*go);
    });
  }
  _listen(time,out){
    this._over(out,this.heard,.9,p=>{
      p.bend('Spine2',X,.045); // the nods are in hero-hands-talk.js
    });
  }
  /** After everything else that moves him, for every picture: breath, and the way from one thing his hands do to the next. */
  after(pose,dt){
    if(!(dt>0))return;this.breathe(pose);this._ease(pose,dt);
  }
  /**
   * One breath, for breast and mouth: his face keeps the time (hero-acting.js, act.air), running, seated and asleep too, where nobody
   * asks this file how he stands. Who has no face counts for himself.
   */
  _air(own){
    const u=this.hero?.body?.face?.act?.air??own%1,{rand}=this;if(u<this.air-.5)this.deep=mix(.78,1.22,rand())*(rand()<.06?1.55:1);
    this.air=u;this.breath=u<.36?smooth(u/.36):1-smooth(clamp((u-.36)/.54));
  }
  /** The breast rises and sinks; more of it, k, for a sleeper. */
  breathe(pose,k=1){
    this._air(this.air);const {m}=this,h=(this.breath-.42)*k,big=this.deep*(1+1.6*(this.tired??0))*(1-.55*smooth(m.speed,.3,2.5))*(m.effort>.3&&m.speed>.5?.5:1);
    pose.bend('Spine2',X,-.026*h*big);pose.bend('Neck',X,.020*h*big);pose.bend('Head',X,.006*h*big);pose.bend('L_Clavicle',Z,.030*h*big);pose.bend('R_Clavicle',Z,-.030*h*big);
  }
  /** Something else begins: the whole of the old attitude goes over into it (hero-ease.js). Up from the ground he rises before he strides out. */
  _ease(pose,dt){
    const {m,hero:h}=this,now=h?.gesture??m0(m),begins=this.doing!==undefined&&now!==this.doing;this.doing=now;
    // Somebody else has drawn him since: a wall, a bed, a horse. Nothing is carried over from before that.
    if(!(Math.abs(m.time-(this.drawn??-9)-dt)<.02))this.ease_.forget();this.drawn=m.time;
    const below=this.ease_.on(dt,begins),deep=h?.gesture?STANDS-pose.P('Pelvis').y:0,held=Math.max(below,deep);
    // Walking crouched or down a flight his hips are low too, and nothing holds him there. air: it only fades after a jump and is never quite 0 again.
    if(h&&h.room!==undefined&&held>.07&&!(m.air>.05)&&!(m.crouch>.05||m.descent>.1))h.room=Math.min(h.room,mix(1.5,.30,smooth(held,.07,.26)));
  }
}
const m0=m=>m.gesture?1:0;
