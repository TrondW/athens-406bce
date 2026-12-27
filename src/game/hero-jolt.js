// What it does to him when he runs into something: the near shoulder goes in,
// a hand comes out to the other, the knees give, and after a hard one he needs two or three steps to find his stride again. Drawn on top
// of whatever he is doing, like a gesture. Told by the bus: 'bump' (a person,
// src/living/jostle.js) and 'knock' (a jar, src/life/jars/).
// Before a wall he slows by himself (hero-walls.js).
import {Vector3,Quaternion} from 'three';
import {axes} from './hero-pose.js';
import {on} from './bus.js';
import {mix,wrap,smooth} from './hero-gait.js';
import {bothHands} from './hero-carry.js';
import {aimAt,gestures} from './hero-gestures.js';
import {Stand} from './hero-stand.js';
import {stepHold} from './hero-climb.js';
import {LOAF,BUNDLE} from './hero-hold.js';
import {HeroProps,looks} from './hero-props.js';
import {Drop} from './hero-drop.js';
import {Leap} from './hero-leap.js';
import {Ready} from './hero-ready.js';
import {Laid} from './hero-lay.js';
import {Lift} from './hero-lift.js';
import {clearArm,handsStay} from './hero-clear.js';
import {goods} from '../life/goods.js';
const ARM=['_UpperArm','_Forearm','_Hand'],held=[0,1,2].map(()=>new Quaternion()),NONE=new Quaternion(),FLUNG=90; // an arm that throws is through him before a tenth of a second is over
const giftOffset=what=>what==='bundle'?BUNDLE.at[2]:what==='loaf'||what==='torn'?LOAF.at[2]:0;
const {X,Y,Z}=axes,TRUNK=['Spine','Spine1','Spine2'],to=new Vector3(),elbow=new Vector3(),fingers=new Vector3(),thumb=new Vector3(),q=new Quaternion(),q0=new Quaternion(),neck=new Quaternion(),head=new Quaternion(),cl=new Quaternion(),cr=new Quaternion(),SIDES=[[0,'L'],[1,'R']],was=[0,1].map(()=>({P:new Vector3(),Q:new Quaternion()}));
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),bell=(u,a,b)=>{const s=v=>{v=clamp(v);return v*v*(3-2*v)};return s(u/a)*(1-s((u-b)/(1-b)))};
// [forward tilt (rad), shoulder back (rad), knees (m), what is left of his speed, seconds he goes short, the pace he keeps then, seconds the hand is out]
export const HARD={brush:[.012,.15,0,.94,0,9,0],walk:[.075,.22,.02,.55,.25,1.5,.62],run:[.19,.30,.075,.34,.62,1.35,.95],jar:[.05,.06,.015,.72,.15,1.9,0]};
const W=9,GIVE=.5;

export class HeroJolt{
  constructor(hero){
    this.hero=hero;if(hero.motion){Stand.on(hero.motion,{hero});this._last(hero.motion)}
    // Low things too he goes up one foot after the other (hero-climb.js).
    if(hero.findLedge){const find=hero.findLedge.bind(hero);hero.findLedge=(...a)=>stepHold(hero.walker,hero.world,find(...a),hero.speed)}
    this.ready=new Ready(hero);this.drop=new Drop(hero);this.leap=new Leap(hero);
    this.t=this.v=this.s=this.sv=0;this.sideways=this.sidev=0;this.trip=0;this.pace=9;this.hand=null;
    on('bump',e=>this.strike(e.force,e.x,e.z,e.side));
    this.props=new HeroProps(hero.body);this.next=[];this.met=new Map();
    // What he buys he pays for with his own hands and puts into the bag, once however much he buys at one stall.
    const bag=id=>!goods[id]?.home&&(goods[id]?.weight??0)<4?looks(id):null;
    on('life:bought',({id}={})=>this.hands('pay',bag(id)?[['receive',{what:bag(id)}]]:[]));
    on('life:sold',({id}={})=>bag(id)?this.hands('give',[['receive',{what:'coins'}]],{what:bag(id)}):this.hands('receive',[],{what:'coins'}));
    on('life:gave',({id,to}={})=>this.hands('give',[],{what:bag(id)??'bundle',recipient:to,item:id,again:true}));
    on('life:paid',()=>this.hands('pay'));on('life:gift',()=>this.hands('thanks'));
    on('life:ate',({home}={})=>this.hands(home?'sip':'eat'));
    this._bag(hero);this._words(hero);if(hero.hold&&hero._carryItem)this.lift=new Lift(hero);hero.hands=(...a)=>this.hands(...a);
    on('knock',e=>{if(e.by==='body'&&e.force!=='rub')this.strike('jar',e.x,e.z,e.side)});
  }
  /**
   * Last of all he looks where the player looks, and his breast goes round with it a little. While his hands are at something the neck does
   * that alone, or they would miss it; no arm hangs in him; and only then is it known where the things in his hands are.
   */
  _last(m){
    if(m.hands){const hands=m.hands.bind(m);m.hands=dt=>{this.props.again(m.pose);hands(dt);if(this.exchange)this._pass(m)}}
    if(!m._gaze)return;const gaze=m._gaze.bind(m);this.gazed=true;
    m._gaze=(dt,s)=>{
      const {pose}=m,near=Math.min(1,pose.toFace??0),N=pose.list[pose.at.Neck],H=pose.list[pose.at.Head];pose.toFace=0;if(near){neck.copy(N.q);head.copy(H.q)}cl.copy(pose.Q('L_Clavicle'));cr.copy(pose.Q('R_Clavicle'));for(const [i,n] of SIDES){was[i].P.copy(pose.P(n+'_Hand'));was[i].Q.copy(pose.Q(n+'_Hand'))}gaze(dt,s);const g=this.hero.gesture,k=.16*m.look[0]*(m.gesture?g?.w??1:0);if(Math.abs(k)>1e-4){
        // The shoulders hang on the neck in these bones: they stay where they were.
        const o=Math.min(1,g?.w??1);pose.bend('Spine2',Y,-k);pose.bend('Neck',Y,k);pose.setQ('L_Clavicle',q.copy(pose.Q('L_Clavicle')).slerp(cl,o));pose.setQ('R_Clavicle',q.copy(pose.Q('R_Clavicle')).slerp(cr,o));
        for(const [i,n] of SIDES)if(pose[n+'hand'].asked){
          const S=pose.P(n+'_UpperArm'),W=pose.P(n+'_Hand'),x=elbow.copy(W).sub(S).normalize(),pole=thumb.copy(pose.P(n+'_Forearm')).sub(S);pole.addScaledVector(x,-pole.dot(x));if(pole.lengthSq()<1e-6)continue;
          q.copy(pose.Q(n+'_Hand')).slerp(was[i].Q,o);pose.limb(n+'_UpperArm',n+'_Forearm',n+'_Hand',to.copy(W).lerp(was[i].P,o),fingers.copy(pole).normalize());pose.setQ(n+'_Hand',q);
        }
      }
      // With his hand at his mouth he looks where he looks.
      if(near){N.q.slerp(neck,near);H.q.slerp(head,near);pose.refresh(pose.at.Neck)}
      // While he walks they swing clear of him anyway; the guard goes over into that and does not let go from one picture to the next.
      const h=this.hero,on=m.gesture||!m.moving&&!(m.air>.05)&&!m.move&&!h.held&&!h.bed&&!h.vault&&!h.swim?.on&&!h.horse?.ridden&&!m.palms?.some(p=>p.w>.02)?1:0;
      this.guard=h.vault||h.bed?0:(this.guard??1)+(on-(this.guard??1))*(1-Math.exp(-(on?16:9)*Math.max(0,dt)));this._clears(pose);
      this.props.draw(pose);
    };
  }
  /** No arm hangs in him, as far as the guard has them. It gives way over a tenth of a second and comes back the same way: a hair's breadth in him or not would else be a hand's breadth from one picture to the next. */
  _clears(pose,late=0){
    const o=(this.gives??=[0,1].map(()=>({t:-9,by:SIDES.map(()=>ARM.map(()=>new Quaternion()))})))[late],time=this.hero.motion.time,dt=time-o.t,soft=dt>=0&&dt<.12?1-Math.exp(-(this.hero.gesture?.draw===gestures.throw.draw?FLUNG:22)*dt):1;o.t=time;
    SIDES.forEach(([,n],k)=>{
      const J=ARM.map(j=>pose.list[pose.at[n+j]]),on=this.guard>.02;J.forEach((b,i)=>held[i].copy(b.q));if(on)clearArm(pose,n);
      let any=false;J.forEach((b,i)=>{q.copy(held[i]).invert().premultiply(b.q);if(this.guard<.98)q.slerp(NONE,1-Math.max(0,this.guard));const g=o.by[k][i];g.slerp(q,soft);if(Math.abs(g.w)<1-1e-7)any=true;b.q.copy(held[i]).premultiply(g)});
      if(on||any)pose.refresh(pose.at[n+'_UpperArm']);
    });
  }
  /**
   * The bag slides along its strap from the hip round to the front, where both hands get at it, and back when it is let go
   * (bag() in hero-perform.js says how far). It stays on its pendulum (hero-gear.js): only the point it hangs from is moved.
   */
  _bag(hero){
    const b=hero.body;if(!b?.follow)return;
    // What he feels bends his breast and lets his arms go with it, after his hands have found their places: those stay in them.
    const feels=b.part?.('acting');if(feels?.follow){const own=feels.follow.bind(feels);feels.follow=(dt,m)=>{handsStay(b.pose,()=>own(dt,m));this._clears(b.pose,1)}}
    const follow=b.follow.bind(b),turn=new Quaternion();let k=0;const laid=this.laid=new Laid(hero);
    b.follow=(dt,m)=>{
      // What he has just set down: nobody else draws that any more.
      if(this.lift?.off&&!hero.held)hero._carryItem();
      this.lift?.tidy();
      const g=b.parts?.bag,want=b.pose.bag??0;b.pose.bag=0;k+=(want-k)*(1-Math.exp(-16*Math.max(0,dt)));if(want<.001&&k<.002)k=0;
      if(g?.userData.at){const at=g.userData.at,home=g.userData.home??=at.clone(),u=Math.sin(Math.PI*k);at.set(home.x-.075*k+.040*u,home.y+.045*k,home.z+.258*k)}
      laid.before(dt,m);follow(dt,m);laid.after(m);if(k&&g)g.quaternion.multiply(turn.setFromAxisAngle(Y,-1.0*k));
    };
  }
  /** Before the first word there is a greeting: a raised hand for whom he has not met for ten minutes, a nod to others. */
  _words(hero){
    if(!hero.converse||!hero.play)return;const converse=hero.converse.bind(hero),play=hero.play.bind(hero);
    hero.converse=(host,who)=>{
      const talk=converse(host,who);if(!talk)return talk;const key=typeof who==='string'?who:who?.id??who,t=hero.motion?.time??0,was=this.met.get(key);this.met.set(key,t);if(this.met.size>60)this.met.delete(this.met.keys().next().value);
      if(this.free()&&!talk.other?.still)this.first=play(was===undefined||t-was>600?'greet':'nod')?hero.gesture:null;return talk;
    };
    // The words may begin with it, the hands of the speaker wait until it is down again.
    hero.play=name=>{const g=this.first;if(g&&hero.gesture===g&&g.t<g.time-.45&&/^(talk|listen)$/.test(name)){this.wait=name;return gestures[name].time}this.first=null;this.wait=null;return play(name)};
  }
  // The existing cast "hold" clip offers the right palm 47 cm
  // forward. Only borrow an idle, standing actor within a shared reach.
  _recipient(id,cast=globalThis.__CAST){
    const actor=cast?.people?.get(id),p=actor?.p;
    if(!p||actor.want!=='idle'||actor.path||actor.follow||p.speed>.05||p.seat||actor.line)return;
    const h=this.hero,m=h.motion,dx=m.x-p.x,dz=m.z-p.z,d=Math.hypot(dx,dz);
    const scale=p.look?.tall??1,wide=scale*(p.look?.broad??1),yaw=p.yaw;
    if(d<.81||d>1.16||Math.abs(wrap(Math.atan2(dx,dz)-yaw))>.54||Math.abs(wrap(Math.atan2(-dx,-dz)-m.yaw))>.83)return;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    // The crowd scales length and breadth independently. Project the
    // open hand rather than the chest, including the sandal lift.
    const y=p.y+(p.rise??0)+(p.look?.shod?.0095:0);
    const palm=new Vector3(p.x+wide*(-.13*c+.47*s),y+scale*1.17,p.z+wide*(.13*s+.47*c));
    if(Math.hypot(palm.x-m.x,palm.z-m.z)>.70*m.scale||Math.abs(palm.y-m.y-1.16)>.24)return;
    return {id,actor,cast,palm,body:p,head:cast.head(id),x:p.x,z:p.z};
  }
  _exchange(g){
    const e=this.exchange,{actor,cast,id}=e,p=actor.p;
    const same=cast.people.get(id)===actor;
    if(!same||p!==e.body||e.gesture!==g||g.t>=2.77||actor.path||actor.follow||actor.line||p.seat||p.speed>.05||
      actor.want!==(e.open&&!e.lower?'hold':'idle')||Math.hypot(p.x-e.x,p.z-e.z)>.075){
      if(e.body.giftPalm===e.contact)e.body.giftPalm=null;
      if(same&&e.open&&!e.lower&&actor.want==='hold'&&!actor.line)cast.clip(id,'idle');
      this.exchange=null;
      return;
    }
    if(!e.open&&g.t>=.85){
      // Let him finish with the last gift before asking for his palm again.
      if(actor.gift)cast.putAway(id);
      cast.clip(id,'hold');e.open=true;
      p.giftPalm=e.contact=e.palm.clone();
    }
    if(!e.lower&&g.t>=2.24){
      const piece=this.props.made.get('R'+e.what);
      if(piece&&cast.receive?.(id,e.what,piece,giftOffset(e.what),e.item)){
        cast.clip(id,'idle');this.exchange=null;
        return;
      }
      cast.clip(id,'idle');e.lower=true;
    }
  }
  _pass(m){
    const e=this.exchange,t=e.gesture.t;
    if(!e.open||t<1.62)return;
    const piece=this.props.made.get('R'+e.what);
    if(!piece)return;
    // The object settles onto the receiver before the giver draws back.
    // Keep it there briefly after his fingers have opened.
    // Bread and bundles are modelled forward of the giver's palm.
    // Keep the same face up while the fingers open underneath.
    const k=smooth(t,1.62,1.96);
    if(!e.rotation)e.rotation=piece.quaternion.clone();
    piece.quaternion.slerp(e.rotation,k);
    m.toLocal(e.contact,to);
    to.sub(fingers.set(0,0,giftOffset(e.what)).applyQuaternion(e.rotation));
    piece.position.lerp(to,k);
    piece.visible=true;
    this.props.any=true;
  }
  /** Has he his hands free, and a floor under him? */
  free(going=false){const h=this.hero,m=h.motion;return !(!m||h.gesture&&!h.gesture.idle||h.held||h.vault||h.bed||h.swim?.on||h.horse&&(h.horse.ridden||h.horse.state==='led')||!h.walker?._isGrounded||!going&&h.now>.3)}
  /**
   * A gesture for something that has happened, if his hands are free for it, and what follows from it: [[name,{what,at,taken}], …].
   * at: {x,y,z} in the city where the hand is wanted. what: a thing of hero-props.js.
   */
  hands(name,then=[],{what=null,at=null,taken=null,to=null,again=false,recipient=null,item=null}={}){
    const h=this.hero,m=h.motion;
    // Asked on the run: he remembers it, brakes, sets his feet, and then does it (_soon).
    if(!this.free()&&this.free(true)&&h.now>.3){this.asked={t:0,args:[name,then,{what,at,taken,to,again,recipient,item}]};return true}
    if(!this.free()||!again&&this.paid===name&&m.time-this.since<12&&m.time>=this.since)return false;
    this.paid=name;this.since=m.time;this.next=then.slice();if(what)this.props.load();
    const gift=recipient&&name==='give'&&this._recipient(recipient);
    if(gift){at=gift.palm;to=gift.head}
    // He turns to it if it is not before him, and looks whom he greets in the face. What is out of reach he does not reach for.
    const p=h.walker.worldPos,o=at??to,x=o?o.x-p.x:0,z=o?o.z-p.z:0,yaw=o?wrap(Math.atan2(x,z)-m.yaw):0;
    if(o&&Math.abs(yaw)>(at?.30:1.1)){h.face=m.yaw+yaw;this.turned=true}if(to)this.eyes={t:0,yaw:clamp(yaw,-1.1,1.1),down:0,time:1.8};
    const near=at&&Math.hypot(x,z)<1.05*m.scale;aimAt(m,near?{...at,y:at.y??m.y+(name==='push'?1.1:.03)}:null,{what,taken});
    const started=!!h.play(name);
    if(started&&gift)this.exchange={...gift,what,item,gesture:h.gesture};
    return started;
  }
  /**
   * What he was asked for on the run: let go of the way within eight tenths of a second and he brakes, turns to it and does it, if it is
   * still near. Whoever runs on did not mean it.
   */
  _soon(dt){
    const a=this.asked,h=this.hero;if(!a)return;a.t+=dt;const at=a.args[2].at,p=h.walker.worldPos,goes=h.aim!=null;
    if(!this.free(true)||a.t>(goes||a.stops===undefined?.8:a.stops+1)||at&&!goes&&Math.hypot(at.x-p.x,at.z-p.z)>2.4){this.asked=null;return}
    if(goes)return;a.stops??=a.t;if(h.now<=.28){this.asked=null;this.hands(...a.args)}
  }
  /** (x,z): from him to what he met; side: 1 if it stands to his left, -1 to his right. */
  strike(force,x,z,side){
    const k=HARD[force],h=this.hero;if(!k||!h.motion||h.vault||h.bed||h.horse?.ridden||h.locked)return;
    const [tilt,turn,knees,keep,trip,pace,hand]=k,yaw=h.motion.yaw,fore=x*Math.sin(yaw)+z*Math.cos(yaw),left=x*Math.cos(yaw)-z*Math.sin(yaw);
    if(!(Math.abs(left)<.12))side=left<0?-1:1;
    // The trunk goes on for a moment while the hips are stopped; the shoulder that struck stays behind.
    this.v+=tilt*fore*W*1.85;this.sv+=turn*side*W*1.7;this.sidev+=(.03+tilt*.5)*side*W*1.8;
    const m=h.motion;if(knees){m.bounce=Math.max(m.bounce??0,130);m.squashSpeed+=knees*15}
    const w=h.walker;if(keep<1){w.velocity.x*=keep;w.velocity.z*=keep;h.force.x=h.force.z=0;h._drop?.()}
    this.trip=Math.max(this.trip,trip);this.pace=pace;
    // After a hard one: a step to catch himself, a look at who it was, and nothing to do with his hands for a while.
    const n=Math.hypot(left,fore)||1;if(m.stand)m.stand.next=Math.max(m.stand.next,4);if(h.gesture?.idle)h.gesture=m.gesture=null;
    if(force!=='brush'){this.eyes={t:0,yaw:clamp(Math.atan2(left,fore),-1.15,1.15),down:force==='jar'?.30:0,time:force==='run'?1.5:1.0}}
    if(force==='run'&&!m.moving&&m.stand)this.step={t:0,x:-left/n,z:-fore/n};
    if(hand&&!h.held)this.hand={side,t:0,time:hand,x:clamp(left,-.55,.55),far:force==='run'?.40:.36,high:-.02};
  }
  /** Called for every picture by hero-motion.js, after the arms. */
  draw(pose,dt,m){
    m.stand?.after(pose,dt);if(!(dt>0))return this.gazed||this.props.draw(pose);const h=this.hero;this._follow(m,dt);if(m.time>5&&!this.props.loading)this.props.load();
    // Something heavy in both arms: he does not run with it.
    this._soon(dt);const load=h.held&&bothHands[h.held.id];if(load&&h.room!==undefined)h.room=Math.min(h.room,mix(3.2,1.45,load.heavy));
    if(this.trip>0){this.trip-=dt;h.room=Math.min(h.room,this.pace)}
    const n=Math.max(1,Math.ceil(dt*60-1e-6)),d=dt/n;
    for(let i=0;i<n;i++){this.v+=(-W*W*this.t-2*GIVE*W*this.v)*d;this.t+=this.v*d;this.sv+=(-W*W*this.s-2*GIVE*W*this.sv)*d;this.s+=this.sv*d;this.sidev+=(-W*W*this.sideways-2*GIVE*W*this.sidev)*d;this.sideways+=this.sidev*d}
    if(Math.abs(this.t)+Math.abs(this.s)+Math.abs(this.sideways)+Math.abs(this.v)*.1>.002){
      const t=clamp(this.t,-.16,.30),s=clamp(this.s,-.45,.45),r=clamp(this.sideways,-.2,.2);
      for(const b of TRUNK){pose.bend(b,X,t/3);pose.bend(b,Y,s/3);pose.bend(b,Z,r/3)}
      // He keeps his eyes where they were: the neck takes most of it back, a little late.
      pose.bend('Neck',Y,-s*.42);pose.bend('Head',Y,-s*.46);pose.bend('Neck',X,-t*.22);pose.bend('Head',X,-t*.30);pose.bend('Neck',Z,-r*.4);pose.bend('Head',Z,-r*.4);
      // The arms fly out for balance, the one away from the push further.
      if(!h.held){const o=clamp((Math.abs(t)+Math.abs(r)-.05)*2.6,0,.62);if(o>.01)for(const [n,k] of [['L',1],['R',-1]]){const f=o*(this.hand?.side===k?.2:1);pose.bend(n+'_UpperArm',Z,k*f);pose.bend(n+'_Forearm',X,-.5*f)}}
    }
    const e=this.eyes;if(e){e.t+=dt;const g=bell(e.t/e.time,.28,.62);if(e.t>=e.time)this.eyes=null;else{pose.bend('Neck',Y,e.yaw*.36*g);pose.bend('Head',Y,e.yaw*.52*g);if(e.down)pose.bend('Head',X,e.down*g)}}
    this._hand(pose,dt,h);this.ready.draw(pose,dt,m);this.drop.draw(pose,dt,m);this.leap.draw(pose,dt,m);if(!h.vault&&!h.swim?.on&&!h.horse?.ridden&&!m.move)m.aloft?.(dt);
    // Both hands at his mouth or up a wall are not the hands of a man who hangs on it: the mantle stays as it lies (hero-mantle.js would gird it).
    const at=h.gesture&&!h.vault&&!h.bed&&!m.moving&&!h.horse?.ridden&&!h.swim?.on;if(at&&!m.wraps){m.wraps='picture';this.wraps=true}else if(!at&&this.wraps){m.wraps=null;this.wraps=false}
    if(!this.gazed)this.props.draw(pose);
  }
  /** What comes after a gesture, and the step with which he catches himself. */
  _follow(m,dt){
    const h=this.hero,g=h.gesture;
    if(this.exchange)this._exchange(g);
    if(this.wait&&(!this.first||h.gesture!==this.first||g.t>=g.time-.45)){const n=this.wait;this.wait=this.first=null;if(h.leads!==false&&h.now<.3&&h.talks?.some(t=>!t.over))h.play(n)} // unless it was over before it began
    if(h.aim!=null)this.next=[];else if(this.next.length&&(!g||g.idle)){const [n,o]=this.next.shift(),rest=this.next;if(!this.hands(n,rest,{...o,again:true}))this.next=[]}
    if(this.turned&&(!g||g.idle||h.aim!=null)){this.turned=false;h.face=null}
    const s=this.step;if(s){
      const S=m.stand;if(!s.t&&!m.moving&&S){if(!S.spots)S._here();S.asked={carry:0};const side=Math.abs(s.x)>.35?(s.x>0?'L':'R'):S.carry>0?'R':'L',p=S.spots[side];S._step(side,{x:clamp(p.x+s.x*.19,-.34,.34),z:clamp(p.z+s.z*.22,-.30,.30),yaw:p.yaw},.26,.045)}
      s.t+=dt;if(s.t>1.1||m.moving){m.stand?.free();this.step=null}
    }
  }
  _hand(pose,dt,h){
    const a=this.hand;if(!a)return;
    a.t+=dt;const u=a.t/a.time;if(u>=1||h.held){this.hand=null;return}
    const g=bell(u,.20,.55);
    // Before the breast, towards the other: the palm goes first, the elbow stays bent.
    const k=a.side,L=k>0?'L':'R';q.copy(pose.Q('Spine2')).multiply(q0.copy(pose.list[pose.at.Spine2].Q0).invert());
    to.set(.45*a.x+k*.10,a.high,a.far).applyQuaternion(q).add(pose.P('Spine2'));
    const from=pose.hold(L);to.lerpVectors(from.clone(),to,g);
    pose.reach(L,to,{elbow:elbow.set(k*.75,-.7,-.25),...(g>.35?{fingers:fingers.set(-k*.18,.92,.35),thumb:thumb.set(-k,.05,.1)}:{})});pose.grip(L,.8-.68*g);
  }
}
