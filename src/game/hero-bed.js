// Going to bed and getting up. A bedroom of four metres has no room for a lens
// behind his back, and from his eyes one sees plaster. So a bed has a picture of
// its own: the lens stands still in a corner by the door, a little above his
// head, and has him, the bed, the lamp on the wall and the light from the
// doorway in it. He turns, sits down, and in the morning he sits there for two
// seconds and gets up. When he walks away the lens glides back to where it
// would be anyway.
//
// How the hips go back, down and up again, and the feet that stay where they
// are, is worked out from the height of the bed; no recording was used.
import {Vector3} from 'three';
import {Glide} from './hero-around.js';
import {ballCast,inStone} from './hero-camera.js';
import {Held,begins,setFoot} from './hero-climb-body.js';
import {clamp,mix,smooth,wrap} from './hero-gait.js';
import {axes} from './hero-pose.js';

const {X}=axes,V=()=>new Vector3(),v=V(),to=V(),palm=V(),elbow=V(),fingers=V(),thumb=V();
const DOWN=1.45,UP=1.7,MORNING=2,IN=1.5,OUT=1.9;
// Whoever wakes here has his feet here, a hand's breadth apart: the balls of them, to the side and ahead.
const FEET=[[.115,.11],[-.115,.07]];

/** His body between sitting (u 0) and standing (u 1). */
class OnBed extends Held{
  constructor(m,p,seated){
    super(m,{edge:{x:p.stand[0],z:p.stand[1]},top:p.floor,high:0,yaw:p.yaw});this.far=Math.hypot(p.seat[0]-p.stand[0],p.seat[1]-p.stand[1]);
    // From the bed to the joints of the hips.
    this.low=p.high+.095;this.H=[0,0,this.S];this.off=[0,0,0];this.t=0;this.feet=FEET.map(([a,b],i)=>({a,b,psi:(i?-1:1)*.14}));
    // His own feet stay where they stand, and his hips begin where they are.
    if(!seated){const s=begins(m,this.l,[0,0,0],this.S);this.off=[s.hip[0],s.hip[1],s.hip[2]-this.S];this.feet=s.feet.map(f=>({a:f.a,b:f.b,psi:f.turn}))}
  }
  /** Hips over the feet before they rise, and behind them before they sink. */
  hips(u){const k=1-smooth(this.t,0,.6),{H,off}=this;H[0]=off[0]*k;H[1]=off[1]*k-this.far*(1-smooth(u,.02,.66));H[2]=off[2]*k+mix(this.low,this.S,smooth(u,.22,1));return H}
  draw(m,dt,u){
    this.t+=dt;const {pose}=m,h=this.hips(u),sat=1-smooth(u,.05,.7),bow=.62*Math.sin(Math.PI*clamp((u+.04)/.92))**2+.10*sat;
    this._idle(m,dt,h,0,null);
    pose.bend('Pelvis',X,bow*.62-.16*sat);for(const n of ['Spine','Spine1','Spine2'])pose.bend(n,X,bow*.18+.075*sat);
    pose.bend('Neck',X,-bow*.38-.03*sat);pose.bend('Head',X,-bow*.34-.10*sat);
    m.feet.forEach((f,i)=>{const o=this.feet[i];m.toLocal(this.place(o.a,o.b,0,v),to);setFoot(m,f.side,f.sign,to.clone(),0,o.psi,.22+.10*sat,0,1)});
    // His hands lie on his knees, push there, and let go.
    const k=1-smooth(u,.34,.78);
    if(k>.004)for(const [side,s] of [['L',1],['R',-1]]){
      const K=pose.P(side+'_Calf'),T=pose.P(side+'_Thigh');palm.copy(K).lerp(T,.24);palm.y+=.085;palm.x-=s*.012;
      pose.hold(side,to);to.lerp(palm,k);to.y+=.05*Math.sin(Math.PI*k);
      pose.reach(side,to,{elbow:elbow.set(s*.75,-.55,-.45),...(k>.5?{fingers:fingers.set(-s*.16,-.28,1),thumb:thumb.set(-s,.15,.1)}:{})});pose.grip(side,.28);
    }
    pose.list.forEach((b,i)=>m.a[i].copy(b.q));m.soft.on=0;m.soft.apply(dt,m.a,m.hip);
  }
  leave(m,ground){this._calm(m);this._stand(m,ground,this.y0,i=>[this.feet[i].a,this.feet[i].b,0,0])}
}

/**
 * place: {stand:[x,z] in front of the bed, seat:[x,z] on its edge, high: of the bed above the floor, or null: a mat, where he only stands, floor, yaw: the way he looks sitting,
 *         door:[x,z], lens:[[x,y,z],…] places for the lens, the best first, aim:[x,y,z]}, all in the city's coordinates.
 */
export class Bedside{
  /** seated: he has slept here and sits already. */
  constructor(hero,place,{seated=false,then=null}={}){
    this.hero=hero;this.place=place;this.then=then;this.t=0;this.wait=0;this.flat=place.high==null;this.u=new Glide(seated&&!this.flat?0:1);this.k=new Glide(0);this.at=0;this.o={};this.body=null;this.state=seated?'sits':'comes';this.morning=seated;this.over=false;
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
        if(this.then&&(this.u.still||this.u.T-this.u.t<.25)){if(this.shot&&this.k.x>.98&&!this.turned)this._turn();this._ready();this.wait=0}
        else if(!hero.locked&&this.u.still){this.wait+=dt;if(this.wait>(this.morning?this.flat?.8:MORNING:.25)||this.wait>.2&&Math.hypot(...w.axes)>.3)this.rise()}
      }else if(this.u.still){this.body?.leave(hero.motion,(a,b)=>w._groundYAt(a,b));this.body=null;this.state='up';this.since=0}
    }
    w._feetY=w._groundYAt(w.worldPos.x,w.worldPos.z);w.worldPos.y=w._feetY+w.eyeHeight;w._velY=0;w._isGrounded=true;w.isCrouching=false;return true;
  }
  /** The night is over; he sits there until the page has gone. */
  slept(){this.morning=true;this.wait=0}
  rise(){if(this.state!=='sits')return;this.state='rises';if(this.shot&&!this.turned)this._turn();this.u.go(1,this.hero.walker.reducedMotion?0:UP)}
  /** Something else happens to him, or he was asked for (V). */
  end(cut=false){this.over=true;if(cut)this.then=null;else this._ready();if(this.body&&!cut)this.body.leave(this.hero.motion,(a,b)=>this.hero.walker._groundYAt(a,b));this.body=null;this._back(cut)}
  _back(cut=false){if(this.k.goal)this.k.go(0,cut||this.hero.walker.reducedMotion?0:OUT)}
  /** Draws him, if it is for this to draw him. */
  draw(m,dt){
    if(this.flat||!this.holds||this.state==='comes')return false;
    this.body??=new OnBed(m,this.place,this.morning);const u=this.u.step(dt);this.body.draw(m,dt,u);return true;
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
