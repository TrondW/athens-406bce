// Going to bed and getting up. A bedroom of four metres has no room for a lens
// behind his back, and from his eyes one sees plaster. So a bed has a picture of
// its own: the lens stands still in a corner by the door, a little above his
// head, and has him, the bed, the lamp on the wall and the light from the
// doorway in it. He turns, sits down, lies down on his side and sleeps; in the
// morning he comes up on his elbow, sits, passes a hand over his face and gets
// up. When he walks away the lens glides back to where it would be anyway.
//
// How the hips go back, down and up again, the legs on to the bed, and the feet
// that stay where they are, is worked out from the height of the bed; no recording was used.
import {Quaternion,Vector3} from 'three';
import {Glide} from './hero-around.js';
import {ballCast,inStone} from './hero-camera.js';
import {Held,begins,setFoot} from './hero-climb-body.js';
import {Spring,clamp,mix,smooth,wrap} from './hero-gait.js';
import {axes} from './hero-pose.js';
import {on} from './hero-perform.js';

const {X,Y,Z}=axes,V=()=>new Vector3(),v=V(),to=V(),palm=V(),elbow=V(),fingers=V(),thumb=V();
const DOWN=1.45,UP=1.7,IN=1.5,OUT=1.9;
// s: he lies down, he sits up again, he sits there with a hand at his eyes. The page of the evening opens when he is so far down.
const LIE=2.8,WAKE=2.5,MORNING=1.25,MAT=.8,PAGE=.5;
// Whoever wakes here has his feet here, a hand's breadth apart: the balls of them, to the side and ahead.
const FEET=[[.135,.055],[-.120,.150]];

const go=(t,a,b)=>{const x=clamp((t-a)/(b-a));return x*x*x*(x*(6*x-15)+10)},hump=(t,a,b)=>t<=a||t>=b?0:Math.sin(Math.PI*(t-a)/(b-a))**2;

/**
 * His body between sitting (u 0) and standing (u 1), and between sitting (l 0) and lying (l 1) on his right side, his face
 * to the room and his head to his right. One order of things down and, backwards, up: the hand on the mattress, the
 * elbow, the legs up while the elbow bears him, and then the shoulder and the head.
 */
class OnBed extends Held{
  constructor(m,p,seated){
    super(m,{edge:{x:p.stand[0],z:p.stand[1]},top:p.floor,high:0,yaw:p.yaw});this.far=Math.hypot(p.seat[0]-p.stand[0],p.seat[1]-p.stand[1]);
    // From the bed to the joints of the hips.
    this.high=p.high;this.low=p.high+.095;this.H=[0,0,this.S];this.off=[0,0,0];this.t=0;this.feet=FEET.map(([a,b],i)=>({a,b,psi:(i?-1:1)*.14}));
    this.hands=[0,1].map(()=>({at:V(),f:V(),k:V(),e:V(),g:.3,on:false}));this.look=[0,0];this.lookTo=[0,0];this.nextLook=.5;this.turnAt=9;this.roll=0;this.rollTo=0;
    // His own feet stay where they stand, and his hips begin where they are.
    if(!seated){const s=begins(m,this.l,[0,0,0],this.S);this.off=[s.hip[0],s.hip[1],s.hip[2]-this.S];this.feet=s.feet.map(f=>({a:f.a,b:f.b,psi:f.turn}))}
  }
  /** Hips over the feet before they rise, and behind them before they sink; lying they are in the middle of the bed. */
  hips(u,l){
    const k=1-smooth(this.t,0,.6),{H,off}=this,up=go(l,.30,.86),r=this.roll;H[0]=off[0]*k+.19*go(l,.22,.82);H[1]=off[1]*k-this.far*(1-smooth(u,.02,.66))-(.31+.03*r)*up;
    H[2]=off[2]*k+mix(this.low,this.S,smooth(u,.22,1))+.085*up-.030*r*up+.035*hump(l,.3,.8);return H;
  }
  /** lie: 0 to 1; asleep: he breathes slowly, and turns over once; rub: a hand over his face. */
  draw(m,dt,u,lie=0,{asleep=false,rub=0}={}){
    this.t+=dt;const {pose}=m,l=lie,stand=m.stand;
    this._quiet(dt,u,l,asleep);
    const h=this.hips(u,l),up=1-smooth(u,.05,.7),bow=.62*Math.sin(Math.PI*clamp((u+.04)/.92))**2+.10*up,sit=up*(1-go(l,0,.5));
    this._idle(m,dt,h,0,null);
    pose.bend('Pelvis',X,bow*.62-.16*up*(1-l*.6));for(const n of ['Spine','Spine1','Spine2'])pose.bend(n,X,bow*.18+(.075*up+.10*l)*(1-1.25*this.roll)+.10*rub);
    pose.bend('Neck',X,-bow*.38-.03*up+.16*rub);pose.bend('Head',X,-bow*.34-.10*up+.16*rub+.10*l);
    const [y,p]=this.look;if(sit>.01){pose.bend('Spine2',Y,y*.16*sit);pose.bend('Neck',Y,y*.38*sit);pose.bend('Head',Y,y*.46*sit);pose.bend('Head',X,p*sit)}
    if(l>.001){
      // The breast goes first and the hips come after; awake, on his elbow, he holds his head up.
      const hip=(12*go(l,.08,.36)+71*go(l,.32,.92))*D,breast=(38*go(l,.02,.38)+18*go(l,.38,.72)+30*go(l,.70,1))*D,lift=(1-go(l,.66,.98)),turn=this.roll;
      pose.bend('Pelvis',Z,hip);const more=breast-hip;for(const [n,k] of [['Spine',.2],['Spine1',.4],['Spine2',.4]])pose.bend(n,Z,more*k);
      pose.bend('Neck',Z,-breast*.42*lift-.07*(1-lift));pose.bend('Head',Z,-breast*.36*lift-.07*(1-lift));
      if(turn>.001){pose.bend('Pelvis',X,-1.05*turn);pose.bend('Neck',X,-.10*turn);pose.bend('Head',X,-.12*turn)}
    }
    stand?.breathe(pose,asleep?2.2:1.2);
    // His eyes fall shut when his head is down, and open before he moves.
    this.shut=(this.shut??(asleep?1:0))+((asleep||l>.93&&this.was<=l&&l<1?1:0)-(this.shut??1))*(1-Math.exp(-(asleep?3:9)*dt));this.was=l;m.shut=this.shut;
    this._legs_(m,l,up);this._arms(m,dt,u,l,rub);
    pose.list.forEach((b,i)=>m.a[i].copy(b.q));m.soft.on=0;m.soft.apply(dt,m.a,m.hip);
  }
  /** What he does while nothing is asked of him. */
  _quiet(dt,u,l,asleep){
    const e=(w,x,to)=>x+(to-x)*(1-Math.exp(-w*dt)),idle=u<.02&&l<.02;
    if(idle){
      if((this.nextLook-=dt)<0){const r=(this.t*.71)%1;this.nextLook=1.5+2.6*r;this.lookTo=r<.3?[0,.10]:[(r-.62)*1.5,(r*7%1-.35)*.24]}
    }else this.lookTo=[0,0];
    for(const i of [0,1])this.look[i]=e(3.2,this.look[i],this.lookTo[i]);
    // Once in the night, and back again.
    if(l>.99&&asleep){if((this.turnAt-=dt)<0){this.rollTo=this.rollTo?0:1;this.turnAt=16}}else if(!asleep)this.rollTo=0;
    const W=2.1,d=this.roll-this.rollTo,v=(this.rollV??0)+W*d,x=Math.exp(-W*dt);this.roll=this.rollTo+(d+v*dt)*x;this.rollV=((this.rollV??0)-W*v*dt)*x;
  }
  _legs_(m,l,up){
    const {pose}=m,H=this.H,r=this.roll;
    m.feet.forEach((f,i)=>{
      const o=this.feet[i],lower=i===1,t0=lower?.26:.34,on=go(l,t0,t0+.50);
      m.toLocal(this.place(o.a,o.b,0,v),to);
      if(on<=0){setFoot(m,f.side,f.sign,to.clone(),0,o.psi,.14+.06*up,0,1);return}
      // From the floor over the edge on to the bed, the left leg on the right one, the knees drawn up a little.
      const P=pose.P('Pelvis'),bed=this.high-this.H[2]+this.S;
      const A=_a.set(P.x+(lower?.70:.60),(bed/m.scale)+(lower?.055:.085+.02*r),P.z+(lower?.02:.15-.10*r)),B=_b.copy(to);B.y+=.082;
      _c.copy(B).lerp(A,on);_c.y+=(.17+.05*i)*Math.sin(Math.PI*on)*(1-on*.35);_c.z+=.13*Math.sin(Math.PI*on);
      // Toes ahead on the floor, away from the head and the soles together on the bed.
      _d.set(f.sign*.30*(1-on)+.05*on,.05+.35*r*on*(lower?.3:1),1);
      pose.limb(f.side+'_Thigh',f.side+'_Calf',f.side+'_Foot',_c,_d);
      setFootQ(m,f,o.psi,on*(lower?1.36:1.30),on*.55);
    });
    void H;
  }
  _arms(m,dt,u,l,rub){
    const {pose}=m,k0=1-smooth(u,.34,.78),bed=(this.high-this.H[2]+this.S)/m.scale,P=pose.P('Pelvis'),r=this.roll;if(k0<.004&&l<=0)return;
    for(const [side,s] of [['L',1],['R',-1]]){
      const h=this.hands[s>0?0:1],T=pose.P(side+'_Thigh'),K=pose.P(side+'_Calf'),want=_w;
      // ---- sitting ----
      want.at.copy(K).lerp(T,s>0?.40:.17);want.at.y+=.085;want.at.x-=s*.012;want.f.set(-s*.16,-.28,1);want.k.set(-s,.15,.1);want.e.set(s*.75,-.55,-.45);want.g=.10;
      // ---- a hand over the face, up from the eyes ----
      const wipe=rub*(s<0?1:0);
      if(wipe>.001){on(pose,'Head',-.012,1.655+.035*Math.sin(this.t*4.2),.128,_c);want.at.lerp(_c,wipe);want.f.lerp(_d.set(.62,.80,-.05).applyQuaternion(headTurn(pose)),wipe);want.k.lerp(_d.set(-.70,.55,-.25).applyQuaternion(headTurn(pose)),wipe);want.e.lerp(_d.set(-.75,-.65,.1),wipe);want.g=mix(want.g,.12,wipe)}
      // ---- down on the elbow, and lying ----
      if(l>.001){
        if(s<0){
          const a=go(l,0,.22),b=go(l,.62,1);
          _c.set(mix(-.42,-.40,l)-.02,bed+.028,-this.far/m.scale*1-.02);m.toLocal(this.place(-.40,-this.far-.06,this.high+.028,v),_c);
          want.at.lerp(_c,a);want.f.lerp(_d.set(-.80,-.06,.60),a);want.k.lerp(_d.set(.55,.05,.80),a);want.e.lerp(_d.set(-.75,-.45,-.55),a);want.g=mix(want.g,.12,a);
          if(b>0){on(pose,'Head',-.112,1.615,.055,_c);if(r>0)_c.y+=.02*r;const Q=headTurn(pose);want.at.lerp(_c,b);want.f.lerp(_d.set(.12,1,.05).applyQuaternion(Q),b);want.k.lerp(_d.set(.05,.10,-1).applyQuaternion(Q),b);want.e.lerp(_d.set(1,-.25,.45-.3*r),b);want.g=mix(want.g,.18,b)}
        }else{
          // The left hand comes over and helps, then lies before the breast; on his back it lies on the belly.
          const a=go(l,.12,.46),n=go(l,.72,1);
          m.toLocal(this.place(-.16-.05*n,-this.far+.02-.03*n,this.high+.030,v),_c);want.at.lerp(_c,a);want.f.lerp(_d.set(-.86,-.08,.40),a);want.k.lerp(_d.set(-.35,.05,-.9),a);want.e.lerp(_d.set(.55,.25,.75),a);want.g=mix(want.g,.16,a);
          if(r>0){on(pose,'Spine1',.02,1.12,.155,_c);const Q=turnOf(pose,'Spine1');want.at.lerp(_c,r);want.f.lerp(_d.set(-.95,.05,.2).applyQuaternion(Q),r);want.k.lerp(_d.set(0,1,0).applyQuaternion(Q),r);want.e.lerp(_d.set(.8,-.55,.1).applyQuaternion(Q),r)}
        }
      }
      // It gets there as a hand does, whatever has changed.
      if(!h.on){h.at.copy(want.at);h.f.copy(want.f);h.k.copy(want.k);h.e.copy(want.e);h.g=want.g;h.on=true;h.v??=V();h.v.set(0,0,0)}
      else{
        const W=l>0||rub>0||u>0?16:6.5,x=Math.exp(-W*dt),c=1-x;for(const n of ['x','y','z']){const d=h.at[n]-want.at[n],q=h.v[n]+W*d;h.at[n]=want.at[n]+(d+q*dt)*x;h.v[n]=(h.v[n]-W*q*dt)*x}
        h.f.lerp(want.f,c*.8);h.k.lerp(want.k,c*.8);h.e.lerp(want.e,c*.8);h.g+=(want.g-h.g)*c;
      }
      const lift=l>0?0:Math.min(.05,h.v.length()*.05),k=l>0?1:k0;pose.hold(side,to);to.lerp(_c.copy(h.at),k);to.y+=lift+.05*Math.sin(Math.PI*k0)*(l>0?0:1);
      pose.reach(side,to,{elbow:elbow.copy(h.e),fingers:fingers.copy(h.f),thumb:thumb.copy(h.k),turn:k});pose.grip(side,h.g);
    }
  }
  leave(m,ground){m.shut=0;this._calm(m);this._stand(m,ground,this.y0,i=>[this.feet[i].a,this.feet[i].b,0,0])}
}
/** Whoever draws his face, over sleeping eyes the lids are shut: motion.shut, 0 to 1. */
function lids(face,m){
  if(!face?.set||face.lids)return;const set=face.set.bind(face),shut={};face.lids=true;
  face.set=o=>{const k=m.shut??0;if(k<.01)return set(o);for(const n in o)shut[n]=/^(jawOpen|mouth|eye(Wide|Look|Squint)|brow)/.test(n)?o[n]*(1-k):o[n];for(const n of ['eyeBlinkLeft','eyeBlinkRight'])shut[n]=Math.max(o[n]??0,k);return set(shut)};
}
const D=Math.PI/180,_a=V(),_b=V(),_c=V(),_d=V(),_w={at:V(),f:V(),k:V(),e:V(),g:0},_q=new Quaternion(),_r=new Quaternion();
const turnOf=(pose,n)=>{const b=pose.list[pose.at[n]];return _q.copy(b.Q).multiply(_r.copy(b.Q0).invert())},headTurn=pose=>turnOf(pose,'Head');
/** A foot that is not on the floor: rolled over with the leg by `roll`, the toes let down by `toes`. */
function setFootQ(m,f,psi,roll,toes){
  const {pose}=m;_q.setFromAxisAngle(Y,(psi-f.sign*m.splay)*(1-roll/1.4)).multiply(m.restFoot[f.side]);
  _q.premultiply(_r.setFromAxisAngle(X,toes)).premultiply(_r.setFromAxisAngle(Z,roll));pose.setQ(f.side+'_Foot',_q.clone());
}

/**
 * place: {stand:[x,z] in front of the bed, seat:[x,z] on its edge, high: of the bed above the floor, or null: a mat, where he only stands, floor, yaw: the way he looks sitting,
 *         door:[x,z], lens:[[x,y,z],…] places for the lens, the best first, aim:[x,y,z]}, all in the city's coordinates.
 */
export class Bedside{
  /** seated: he has slept here and sits already. */
  constructor(hero,place,{seated=false,then=null}={}){
    this.hero=hero;this.place=place;this.then=then;this.t=0;this.wait=0;this.flat=place.high==null;this.u=new Glide(seated&&!this.flat?0:1);this.k=new Glide(0);this.lie=new Glide(seated&&!this.flat?1:0);this.rub=new Spring();this.at=0;this.o={};this.body=null;this.state=seated?'sits':'comes';this.morning=seated;this.over=false;
    const w=hero.walker,p=w.worldPos;this.from=[p.x,p.z];this.way=new Glide(0);this.shot=this._choose();
    const quick=w.reducedMotion;if(seated){this.k.set(this.shot?1:0);this._turn()}else{if(this.shot)this.k.go(1,quick?0:IN);const d=Math.hypot(p.x-place.stand[0],p.z-place.stand[1]);this.T=quick?0:Math.max(.5,d/.8);this.way.go(1,this.T)}
  }
  /** He is not his own master. */
  get holds(){return !this.over&&this.state!=='up'}
  get done(){return (this.over||this.state==='up')&&this.k.still&&this.k.x===0}
  /** The page over the city may open now. */
  _ready(){const f=this.then;this.then=null;f?.()}
  /** Unseen, while the lens stands in its corner, the view turns to the door: that is what he sees when he goes. */
  _turn(){const {hero,place}=this,w=hero.walker,[x,z]=place.stand;w.yaw=w._seenYaw=Math.atan2(x-place.door[0],z-place.door[1]);w.pitch=w._seenPitch=-.04;if(hero._yaw!==undefined){hero._yaw=w.yaw;hero._pitch=w.pitch}this.turned=true}
  _choose(){
    const {hero,place}=this,{world}=hero,[x,z]=place.seat,[a,b]=place.stand,y=place.floor,A=[x,y+(place.high??.8)+.72,z],B=[a,y+1.55,b];
    for(const E of place.lens)if(!inStone(world,E,.12)&&ballCast(world,A,E,.09)>=1&&ballCast(world,B,E,.09)>=1)return {E};
    return null;
  }
  /** Before the capsule moves. True while he sits, or is about to. */
  carry(dt){
    if(!this.holds)return false;const {hero,place}=this,w=hero.walker,[x,z]=place.stand;this.t+=dt;
    if(this.state==='comes'){
      const was=this.way.x,g=this.way.step(dt),dx=(x-this.from[0])*(g-was),dz=(z-this.from[1])*(g-was),n=dt>0?1/dt:0;w.velocity.set(dx*n,0,dz*n);
      w.worldPos.x=mix(this.from[0],x,g);w.worldPos.z=mix(this.from[1],z,g);hero.face=place.yaw;
      if(this.way.still&&(Math.abs(wrap(hero.motion.yaw-place.yaw))<.12&&hero.motion.feet.every(f=>f.mode==='lock')||this.t>this.T+1.2)){this.state='sits';if(!this.flat)this.u.go(0,w.reducedMotion?0:DOWN)}
    }else{
      w.velocity.set(0,0,0);w.worldPos.x=x;w.worldPos.z=z;hero.face=null;hero.heading=place.yaw;
      if(this.state==='sits'){
        const down=this.u.still||this.u.T-this.u.t<.25,quick=w.reducedMotion,asks=Math.hypot(...w.axes)>.3;
        // Sitting he does not stop: the hand goes to the mattress as the hips touch it.
        if(!this.flat&&down&&this.then&&!this.lie.goal)this.lie.go(1,quick?0:LIE);
        if(this.then&&down&&(this.flat||this.lie.x>=PAGE)){if(this.shot&&this.k.x>.98&&!this.turned)this._turn();this._ready();this.wait=0;this.night=0}
        else if(!hero.locked&&!this.then&&this.u.still){
          this.wait+=dt;
          if(!this.flat&&this.lie.goal){if(this.wait>(this.morning?.45:.1)){this.lie.go(0,quick?0:asks?1.3:WAKE);this.wait=0}}
          else if(this.lie.still){this.sits=(this.sits??0)+dt;if(this.sits>(this.flat?this.morning?MAT:.25:this.morning?quick?.4:MORNING:.25)||this.sits>.2&&asks)this.rise()}
          else if(asks)this.lie.within(.8);
        }
      }else if(this.u.still){this.body?.leave(hero.motion,(a,b)=>w._groundYAt(a,b));this.body=null;this.state='up';this.since=0}
    }
    w._feetY=w._groundYAt(w.worldPos.x,w.worldPos.z);w.worldPos.y=w._feetY+w.eyeHeight;w._velY=0;w._isGrounded=true;w.isCrouching=false;return true;
  }
  /** The night is over; he sits there until the page has gone. */
  slept(){this.morning=true;this.wait=0;this.sits=0}
  rise(){if(this.state!=='sits')return;this.state='rises';if(this.shot&&!this.turned)this._turn();this.u.go(1,this.hero.walker.reducedMotion?0:UP)}
  /** Something else happens to him, or he was asked for (V). */
  end(cut=false){this.over=true;if(cut)this.then=null;else this._ready();if(this.body&&!cut)this.body.leave(this.hero.motion,(a,b)=>this.hero.walker._groundYAt(a,b));this.body=null;this._back(cut)}
  _back(cut=false){if(this.k.goal)this.k.go(0,cut||this.hero.walker.reducedMotion?0:OUT)}
  /** Draws him, if it is for this to draw him. */
  draw(m,dt){
    if(this.flat||!this.holds||this.state==='comes')return false;
    if(!this.body){this.body=new OnBed(m,this.place,this.morning);lids(this.hero.body?.face,m)}const u=this.u.step(dt),l=this.lie.step(dt);
    // Awake again he passes a hand over his face before he gets up.
    const t=this.sits??0,rub=this.morning&&this.state==='sits'&&!this.lie.goal?1:0;this.rub.to(rub*(l<.12?1:0)*(t<MORNING-.4?1:0),8,dt);
    this.body.draw(m,dt,u,l,{asleep:l>.99&&(this.hero.locked||!!this.lie.goal),rub:this.rub.x<.002?0:this.rub.x});return true;
  }
  /** The lens of this picture: q as the camera behind him would have it. */
  lens(dt,q){
    // On his feet again: the picture holds until he goes, or the view is turned by hand.
    if(this.state==='up'&&this.k.goal){this.since+=dt;const {hero}=this;if(hero.now>.25||this.since>.15&&hero.looked<.1)this._back()}
    if(!this.shot)return q;const g=this.at=this.k.step(dt);if(g<=1e-5)return q;
    const {o}=this,{E}=this.shot,{aim}=this.place,world=this.hero.world,p=this.hero.walker.worldPos,x=mix(q.x,E[0],g),y=mix(q.y,E[1],g),z=mix(q.z,E[2],g);
    // Never through anything on the way.
    const n=[p.x,this.hero.walker._feetY+1.5,p.z],P=[x,y,z],f=g<.999?ballCast(world,n,P,.1):1;if(f<1)for(let i=0;i<3;i++)P[i]=n[i]+(P[i]-n[i])*f;
    const ax=aim[0]-E[0],ay=aim[1]-E[1],az=aim[2]-E[2],a0=Math.atan2(q.dx,q.dz),b0=Math.asin(clamp(q.dy,-1,1));this.dy=(this.dy??0)+wrap(Math.atan2(ax,az)-a0-(this.dy??0));
    const a=a0+this.dy*g,b=mix(b0,Math.atan2(ay,Math.hypot(ax,az)),g),c=Math.cos(b),wide=this.hero.walker.engine.camera.aspect||1.6;
    o.x=P[0];o.y=P[1];o.z=P[2];o.dx=Math.sin(a)*c;o.dy=Math.sin(b);o.dz=Math.cos(a)*c;o.fov=mix(q.fov,clamp(48*1.6/Math.min(1.6,wide),48,72),g);o.cut=0;return o;
  }
}
