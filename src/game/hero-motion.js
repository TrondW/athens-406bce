import {restHands,ledgeGrip} from './hero-handcraft.js';
// Lykos on his feet. Takes the capsule's movement and gives a whole body:
// which foot is down and stays down, when the next one lifts, how high the
// ground is under each, how the trunk leans, and where he looks. A foot on the
// ground is held in the city's own coordinates until it leaves it, so it
// cannot slide. Metres of the 1.8 m body inside, metres of the city outside.
import {Quaternion,Vector3} from 'three';
import {axes} from './hero-pose.js';
import {PARTS} from './hero-moves.js';
import {ride} from './horse-rider.js';
import {footing,lies,WAYS} from './hero-footing.js';
import {Swing} from './hero-swing.js';
import {Spring,ankleAt,FOOT,Gaits,stepAt,dutyAt,running,sampler,clamp,smooth,mix,wrap,foldOf} from './hero-gait.js';

const {X,Y,Z}=axes,TAU=Math.PI*2,TAKES=.22,ease=(k,dt)=>1-Math.exp(-k*dt);
const v=new Vector3(),w=new Vector3(),u3=new Vector3(),w1=new Vector3(),w2=new Vector3(),w3=new Vector3(),q=new Quaternion(),q2=new Quaternion(),T0=new Vector3(),HEEL=.10;
const ROPE=.0075;                  // half as thick as a rein or halter in the hand
const REST=.105,TOE=.13;           // half the width between the feet, and how far the toes turn out
const REACH=.7935;                 // longest leg from hip to ankle
const FOLD=.305;                   // and the shortest: a knee bent by 135 degrees, no further
const KNEE=20*Math.PI/180;         // how far the plane of a knee may turn in a sixtieth of a second
const LIFTS=[-.35,-.7,-1.1];         // how far a heel may be off the ground
const TWIST=.72;                   // how far the hips turn over a standing foot before he spins on the ball of it
const HIGH=.90;                    // his weight above the ground

/** x, but never further than most, and without a corner there. */
const bowed=(x,most)=>most*Math.tanh(x/most);

/**
 * What is left of the old pose after a change, let go like a spring that never
 * swings over. The body goes on with the speed it had: the first picture is the
 * old movement carried on, and the second shows how fast the new one goes.
 */
class Soft{
  constructor(n){
    const V=()=>Array.from({length:n},()=>new Vector3()),Q=()=>Array.from({length:n},()=>new Quaternion());
    this.x=V();this.v=V();this.old=Q();this.new=Q();this.speed=V();this.hip=new Vector3();this.hipV=new Vector3();this.hipOld=new Vector3();this.hipNew=new Vector3();this.hipSpeed=new Vector3();this.on=0;
  }
  /** W: how quickly it goes, a second; H: the same for the hips. Z under 1: it swings over and back, as arms do that hang. */
  start(W=13,H=W,Z=null){this.on=this.known?1:0;this.W=W;this.H=H;this.Z=Z}
  /** Put somewhere else: there is no old pose to go on from. */
  forget(){this.on=0;this.known=false}
  /** a: the joints, hip: the place of the hips; changed here. */
  apply(dt,a,hip){
    const {x,v,old,speed,W,H,Z}=this,n=a.length,h=Math.max(dt,1e-3);
    if(this.on===1){
      for(let i=0;i<n;i++){const s=speed[i],l=s.length()*h;q.copy(old[i]);if(l>1e-6)q.premultiply(q2.setFromAxisAngle(w.copy(s).normalize(),l));turnOf(q.multiply(q2.copy(a[i]).invert()),x[i]);this.new[i].copy(a[i])}
      this.hip.copy(this.hipOld).addScaledVector(this.hipSpeed,h).sub(hip);this.hipNew.copy(hip);
    }else if(this.on){
      if(this.on===2){
        for(let i=0;i<n;i++)v[i].copy(speed[i]).addScaledVector(turnOf(q.copy(a[i]).multiply(q2.copy(this.new[i]).invert()),u3),-1/h);
        this.hipV.copy(this.hipSpeed).sub(u3.copy(hip).sub(this.hipNew).divideScalar(h));
      }
      const go=(x,v,W)=>{const e=Math.exp(-W*dt);u3.copy(v).addScaledVector(x,W);x.addScaledVector(u3,dt).multiplyScalar(e);v.addScaledVector(u3,-W*dt).multiplyScalar(e)};
      const swing=(x,v,W,Z)=>{const d=W*Math.sqrt(1-Z*Z),e=Math.exp(-Z*W*dt),c=Math.cos(d*dt),s=Math.sin(d*dt)/d;u3.copy(x);x.multiplyScalar(e*(c+Z*W*s)).addScaledVector(v,e*s);v.multiplyScalar(e*(c-Z*W*s)).addScaledVector(u3,-e*W*W*s)};
      for(let i=0;i<n;i++)Z&&Z[i]<1?swing(x[i],v[i],W,Z[i]):go(x[i],v[i],W);go(this.hip,this.hipV,H);
    }
    if(this.on){
      let most=this.hip.lengthSq();for(let i=0;i<n;i++){const l=x[i].length();most=Math.max(most,l*l);if(l>1e-5)a[i].premultiply(q.setFromAxisAngle(w.copy(x[i]).divideScalar(l),l))}
      hip.add(this.hip);this.on=most<1e-6&&this.on>2?0:Math.min(3,this.on+1);
    }
    for(let i=0;i<n;i++){turnOf(q.copy(a[i]).multiply(q2.copy(old[i]).invert()),speed[i]).divideScalar(h);old[i].copy(a[i])}
    this.hipSpeed.copy(hip).sub(this.hipOld).divideScalar(h);this.hipOld.copy(hip);if(!this.known){this.known=true;for(const s of speed)s.set(0,0,0);this.hipSpeed.set(0,0,0)}
  }
}
/** A thing that hangs: pushed, it swings over and comes to rest. */
class Sway{
  constructor(){this.x=this.v=0}
  to(goal,W,Z,dt){const x=this.x-goal,d=W*Math.sqrt(1-Z*Z),e=Math.exp(-Z*W*dt),c=Math.cos(d*dt),s=Math.sin(d*dt)/d;this.x=goal+e*(x*(c+Z*W*s)+this.v*s);this.v=e*(this.v*(c-Z*W*s)-x*W*W*s);return this.x}
}
const turnOf=(q,out)=>{const s=q.w<0?-1:1,n=Math.hypot(q.x,q.y,q.z);if(n<1e-7)return out.set(0,0,0);return out.set(q.x,q.y,q.z).multiplyScalar(s*2*Math.atan2(n,s*q.w)/n)};

/** What he carries, by the name it has in hero.js: how heavy it is for him, 0 to 1, and whether it hangs from the right hand. Round what lies in both hands hero-carry.js bends his back; the pot he only embraces. */
const BEARS={pot:[.6,0],coals:[.4,0],lump:[.7,0],oil:[1,0],bucket:[.9,1],basket:[.45,1],olives:[.55,1],wood:[.6,1],jug:[.4,1],billet:[.25,1],leeks:[.1,1]},SOME=[.4,0],FREE=[0,0];

/** Which way a part of him faces, seen from his hips' heading. */
const facing=(pose,n)=>{v.set(0,0,1).applyQuaternion(q2.copy(pose.Q0(n)).invert()).applyQuaternion(pose.Q(n));return Math.atan2(v.x,v.z)};
/** Between -1 and 1, never the same twice, over seconds. Each n goes its own way. */
const drift=(t,n)=>.6*Math.sin(t*.93+n*2.1)+.4*Math.sin(t*(1.51+.13*n)+n*4.7);
// The push on him along x and z; how far his head and his chest have turned before the hips; where he stands beside the capsule.
const BACK=.13; // m the hips go back for each radian he bows
const SOLE=[[.20,0],[.17,.028],[.17,-.028],[.10,.038],[.10,-.038],[.02,.034],[.02,-.034],[-.045,.024],[-.045,-.024]]; // along and across, m
const SPRINGS=['talls','pushX','pushZ','castX','castZ','headTurn','chestTurn','wayX','wayZ','restX','restZ','weight','lookTurn','lookNod','runs','gait','burden','steps','climbs','falls','leans','rolls','goes','ones','laden','tires','carries','gathers','wets','bobs','slowing','downs','stoops','fits','tarry','ducks','hangs','backs','wadings'];
/** Down a flight: how far before the hips the feet come down, and how long they stay, for a step of so many metres: one tread at a time he walks, two at a time he drops. */
const LATE=.12; // seconds of the quick step after a recorded foot
const JOGS=3.2; // m/s: who wants no more than this jogs down a flight tread by tread, as ever
const WANT=.09; // running down: how far a foot lands before the capsule, which goes some centimetres before his hips
export const REACHUP=.62; // the highest step that he takes without his hands
const HEADS=7.7,CHESTS=6.8; // rad/s, how fast head and chest turn at most
const STEP=.45; // and farther than this before it he cannot set one down
const TALL=.08,UNDER=.15,DOWNS=l=>mix(.52,.32,smooth(l,.40,.60));
export class HeroMotion{
  constructor(pose,clips,{scale=1,onStep=null}={}){
    this.pose=pose;this.scale=scale;this.onStep=onStep;
    this.gaits=new Gaits(pose);
    this.idle=still(pose,clips.idle);this.talk=clips.talk&&still(pose,clips.talk);this.listen=clips.listen&&still(pose,clips.listen);
    this.mean=this.gaits.mean;
    this.keys={rise:key(pose,rise),fall:key(pose,fall),tuck:key(pose,tuck)};
    this.a=pose.list.map(()=>new Quaternion());this.b=pose.list.map(()=>new Quaternion());
    pose.rest();
    this.restFoot={L:pose.Q('L_Foot').clone(),R:pose.Q('R_Foot').clone()};
    this.restToe={L:pose.list[pose.at.L_Toe0].q0.clone(),R:pose.list[pose.at.R_Toe0].q0.clone()};
    this.splay=Math.atan2(.034,.134);
    this.phase=.61;this.time=0;this.yaw=0;this.lean=0;this.roll=0;this.crouch=0;this.air=0;this.cut=0;this.spin=0;this.level=null;this.drop=0;this.squash=0;this.squashSpeed=0;
    this.soft=new Soft(pose.n);this.palms=[0,1].map(()=>({P:new Vector3(),w:0,on:false}));this.move=null;this._move=null;this.hip=new Vector3();this.parts=PARTS.map(n=>pose.at[n]);{const arms=PARTS.filter(n=>/Arm|Forearm|Hand|Clavicle/.test(n));this.arms=arms.map(n=>pose.at[n]);this.hung=arms.map(n=>/Upper/.test(n)?.36:/Fore/.test(n)?.62:1);this.armed=new Set(this.arms);this.armsQ=this.arms.map(i=>this.a[i]);this.loose=new Soft(arms.length);this.none=new Vector3();this.sways=[new Sway(),new Sway(),new Sway()]}this.bearing=['R_Clavicle','R_UpperArm','R_Forearm'].map(n=>pose.at[n]).filter(i=>i!==undefined);
    for(const k of SPRINGS)this[k]=new Spring();this.side=0;this.rest=new Vector3();this.ahead=new Vector3();
    this.speed=0;this.moving=false;this.look=[0,0];this.gesture=null;this.effort=0;this.talking=0;
    // What he wears and bears changes his arms (hero.js and hero-wear.js may set it): carry 'none', or 'forearm' for a mantle over the left arm; load 0 to 1, a
    // heavy thing before him.
    this.carry='none';this.load=0;
    // Whose breath lifts his chest: a function that gives 0 (out) to 1 (in), such as ()=>body.face.act.breath. Without one he keeps time himself.
    this.breathes=null;
    // Who has a say in how he stands, any of: foot(f,goal) moves the place a foot is to stand on (goal in metres of the city, f.side, f.sign; f.goalYaw its heading),
    // step(f) sets how high and how long a small step is (f.lift, f.took), body(pose,dt,motion) bends hips and trunk before the legs reach for the ground.
    // On a flight or on rough ground he looks for his places himself, and foot() is not heard. What he is doing: motion.stance.
    this.standing=null;
    this.left=['L_Clavicle','L_UpperArm','L_Forearm','L_Hand'].map(n=>pose.at[n]);this.right=['R_Clavicle','R_UpperArm','R_Forearm','R_Hand'].map(n=>pose.at[n]);this.waist=['Pelvis','Spine','Spine1','Spine2'].map(n=>pose.at[n]);
    this.feet=[['L',1,0],['R',-1,.5]].map(([side,sign,offset])=>({side,sign,offset,mode:'lock',P:new Vector3(),yaw:0,a:0,h:0,off:new Vector3(),offYaw:0,g0:0,t:0,from:new Vector3(),fromYaw:0,A:new Vector3(),slope:0,p0:2,need:0,far:0,age:0,last:new Vector3(),slip:new Vector3(),turn:new Spring(),clear:new Spring(),o:new Vector3(),hop:new Spring()}));
  }
  /** Put him down at once, both feet square. */
  place(x,y,z,yaw,ground=null){
    this.x=x;this.y=y;this.z=z;this.yaw=yaw;this.level=y;this.speed=this.vx=this.vz=0;this.moving=false;this.move=this._move=null;this.soft.forget();this.lean=this.roll=this.drop=this.dropSpeed=this.squash=this.squashSpeed=this.air=this.cut=this.spin=this.fast=this.toTurn=this.leap=0;this.trots=false;this.bobs.set(1);this.fits.set(1);this.tarry.set(1);this.bob=1;this.flight=null;this.miss=0;for(const k of SPRINGS)this[k].set();this.side=0;this.rest.set(0,0,0);this.ahead.set(0,0,0);this.stops=0;this.coast=0;this.gives=0;this.loose.forget();this.slowed=0;for(const w of this.sways)w.x=w.v=0;
    // Nothing of the flight he was on, and of how fast the ground rose there, comes with him.
    this.line=this.bore=this.stood=this.tread=undefined;this.was_=this.ramped=y;this.rose=this.sagged=this.descent=this.stairs=this.fell=this.since=0;this.about=this.coming=this.faced=null;this.settles=this.fell_=this.ended=this.leaves=this.landed=this.hurry=this.was_mv=false;this.grade=this.felt=this.treads=this.pace=0;
    for(const f of this.feet){f.mark=null;f.edge=f.wrung=f.sent=f.passed=f.kept=false;f.count=-1e9;f.lands=f.was_=undefined;f.pace?.set(0,0,0);f.off.set(0,0,0);f.slip.set(0,0,0);if(f.way)f.way.on=false}
    this.plan=null;if(ground)this._settle(ground,x,z,yaw,false);
    for(const f of this.feet){this._goal(f);f.P.set(f.goal.x,0,f.goal.z);f.P.y=ground?this._ground(f,ground,f.goal.x,f.goal.z,f.goalYaw):y;f.yaw=f.goalYaw;f.mode='lock';f.a=f.h=f.need=f.far=0;f.p0=2;f.turn.set();f.clear.set()}
  }
  /** Recorded moves have arrived, see hero-moves.js. The steady gaits need none of them. */
  learn(){}
  toWorld(lx,lz,out){const s=Math.sin(this.yaw),c=Math.cos(this.yaw),k=this.scale;out.x=this.x+k*(lx*c+lz*s);out.z=this.z+k*(lz*c-lx*s);return out}
  toLocal(p,out){const dx=p.x-this.x,dz=p.z-this.z,s=Math.sin(this.yaw),c=Math.cos(this.yaw),k=1/this.scale;return out.set(k*(dx*c-dz*s),k*(p.y-this.y),k*(dx*s+dz*c))}
  _stand(f,bare=false){
    f.goal??=new Vector3();
    const wide=mix(REST,.15,this.crouch);
    this.toWorld(f.sign*wide,f.sign*(.02+.10*this.crouch),f.goal);if(!bare){f.goal.x+=this.rest.x+this.ahead.x;f.goal.z+=this.rest.z+this.ahead.z}
    // While he turns on the spot a foot is set down for where the hips will be.
    f.goalYaw=this.yaw+f.sign*TOE+clamp(this.toTurn??0,-.62,.62);
    if(!bare&&!this.moving)this.standing?.foot?.(f,f.goal);
  }
  /**
   * He comes to rest at x,z: on uneven ground he looks for places for his feet (hero-footing.js) and keeps them until he goes,
   * is pushed away, or turns. As he stands: his body between them, his weight on the lower one.
   */
  _settle(ground,x,z,yaw,keep=true){
    // A foot that is past the other one on its way over an edge comes down where it was going.
    const feet=keep?this.feet.map(f=>f.way?.on&&f.passed?{x:f.way.to.x,z:f.way.to.z,yaw:f.yaw,down:true,fixed:true}:{x:f.P.x,z:f.P.z,yaw:f.yaw,down:f.mode==='lock'}):null,p=footing(ground,x,z,yaw,this.scale,feet);
    this.plan={x,z,yaw,at:this.time,spots:p};if(p)this.rest.set(p.x-x,0,p.z-z);return p;
  }
  /** Where this foot is to stand, now that he stands. */
  _goal(f){
    this._stand(f);const p=this.plan?.spots;if(!p||this.moving||this.crouch>.3||Math.abs(this.toTurn??0)>.5)return;
    const s=p.feet[f.sign>0?0:1];f.goal.x=s.x;f.goal.z=s.z;f.goalYaw=s.yaw;
  }
  /** How far a standing foot is from where it is to stand: over 1 he takes a step. On a flight a hand's breadth counts, and most of all the wrong tread. */
  _amiss(f){
    const p=this.plan?.spots,k=this.scale;
    return (f.wrung?2:0)+Math.hypot(f.goal.x-f.P.x,f.goal.z-f.P.z)/((p?.03:.13)*k)+Math.abs(wrap(f.goalYaw-f.yaw))/.55+(p&&!this.moving&&Math.abs(f.P.y-p.feet[f.sign>0?0:1].y)>.05?2:0);
  }
  // Rise of the ground from heel to ball. A step edge does not count as a slope.
  _ground(f,ground,x=f.P.x,z=f.P.z,yaw=f.yaw){
    {const p=this.moving?null:this.plan?.spots?.feet[f.sign>0?0:1];if(p&&!p.slope&&Math.abs(x-p.x)+Math.abs(z-p.z)<.015){f.slopeGoal=0;return p.y}}
    const s=Math.sin(yaw)*this.scale,c=Math.cos(yaw)*this.scale,ball=ground(x+s*.12,z+c*.12),heel=ground(x-s*.05,z-c*.05),d=ball-heel;
    if(Math.abs(d)<.085*this.scale){f.slopeGoal=Math.atan2(d,.17*this.scale);return heel+d*.29}
    f.slopeGoal=0;return Math.max(ball,heel);
  }
  /** How far along the foot has to move, in metres, to stand on one tread and not in the riser before or behind it. */
  _tread(ground,x,z,yaw,way=0){
    const k=this.scale,s=Math.sin(yaw),c=Math.cos(yaw),h=d=>ground(x+s*d*k,z+c*d*k),edge=.06*k;
    const cost=t=>{const heel=h(t-.075),mid=h(t+.03),ball=h(t+.11),tip=h(t+.155),toe=h(t+.215);if(heel-mid>edge||mid-ball>edge||tip-ball>edge||toe-tip>edge)return 9;return Math.abs(t)+(ball-mid>edge||mid-heel>edge?.05:0)+(tip-toe>edge?.02:0)+(ball-tip>edge?.06:0)};
    let best=0,least=cost(0);if(least===0)return 0;
    for(let t=.02;t<=.2;t+=.02)for(const v of [t,-t]){if(v*way<0)continue;const e=cost(v);if(e<least-1e-6){least=e;best=v}}
    return best*k;
  }
  /** 0 to 1: how much of a flight goes down before him. He sees it a step before he is on it. */
  _descent(dt,s,speed){
    let see=0,near=0;
    if(speed>.4&&s.grounded){
      if(!(this.gait.x>.5)&&!(this.stairs>.5)){ // more than one tread down, and with an edge: not a slope, not a kerb
        const y=d=>s.ground(s.x+s.vx/speed*d,s.z+s.vz/speed*d),d=.42*speed;let was=y(d+.05),edge=0;for(let i=1;i<=6;i++){const g=y(d+.05+.1*i);edge=Math.max(edge,was-g);was=g}
        near=smooth(edge,.06,.11)*smooth(s.y-was,.20,.28)*smooth(speed,1.7,2.1);
      }
      const far=mix(.6,1,smooth(speed,1,3)),y=d=>s.y-s.ground(s.x+s.vx/speed*d*far,s.z+s.vz/speed*d*far),half=y(.5),all=y(1);
      if(all<1.1*far&&half>-.03)see=smooth(all/far,.12,.36);
    }
    // A spring that never swings over, so that the hips begin to sink without a jerk.
    const W=13,want=see*(1-this.crouch),x=(this.descent??0)-want,c=(this.sinking??0)+W*x,e=Math.exp(-W*dt);
    {const W=near>(this.nears??0)?17:9,x=(this.nears??0)-near,c=(this.nearing??0)+W*x,e=Math.exp(-W*dt);this.nearing=((this.nearing??0)-W*c*dt)*e;this.nears=clamp(near+(x+c*dt)*e)}
    this.sinking=((this.sinking??0)-W*c*dt)*e;return this.descent=clamp(want+(x+c*dt)*e);
  }
  /**
   * The flight he is on or comes to: how deep a tread is on his way, how high, and how many he takes at a time.
   * The ground is felt only when a foot comes down, or a few times a second. Null on anything that is not a flight.
   */
  _flight(s,speed,runs){
    const dx=s.vx/speed,dz=s.vz/speed,y=d=>s.ground(s.x+dx*d,s.z+dz*d),D=.06,edges=[];let last=y(-.30),up=0;
    for(let d=-.30+D;d<1.5&&edges.length<5;d+=D){
      const h=y(d),r=h-last;last=h;if(Math.abs(r)<.07){if(Math.abs(r)>.03)return null;continue}
      if(Math.abs(r)>.42||up*r<0)break;up+=r;let a=d-D,b=d;for(let i=0;i<4;i++){const m=(a+b)/2;Math.abs(y(m)-h)<.02?b=m:a=m}
      edges.push(b);
    }
    const n=edges.length-1;if(n<1)return null;const tread=(edges[n]-edges[0])/n,rise=up/(n+1);if(tread<.2||tread>1.1)return null;
    // At a walk he goes down one tread at a time, also on the first ones, where he is still slowing down.
    const most=(runs?3.9:up<0?4.4:2.95)+(this.flight?.n===1?.15:-.1);let take=1;while(!(up<0&&speed<2.5&&speed<7.2*tread)&&speed/(take*tread)>most&&(take+1)*Math.abs(rise)<.44&&take<3)take++;
    return {tread,rise,n:take};
  }
  /**
   * On a flight, and over every edge, his hips go neither with the capsule, which goes from tread to tread, nor along a ramp behind it: they go evenly from
   * the place of the foot that bears him to the place where the next one comes down, up or down. So half of a step down is done when that foot takes his weight.
   * this.sagged: how much lower that is than the ramp.
   */
  _line(dt,s,speed,not){
    const L=this.line??={y:this.level,v:0,r:0},B=this.bore??={x:0,y:0,z:0,edge:false,on:false};let on=0,goal=0,rate=0;
    if(!not&&this.moving&&!this.about&&(speed>.35||speed>.02&&this.downs.x>.5)){
      const dx=s.vx/speed,dz=s.vz/speed,far=p=>(p.x-s.x)*dx+(p.z-s.z)*dz;let next=null,edge=false;
      if(B.on&&(far(B)>.6||far(B)<-1.6))B.on=false;
      // Another way now, or back: what went up goes down.
      const same=dx*(this.lineX??dx)+dz*(this.lineZ??dz);if(same<.995||this.lineX===undefined){if(same<.3)B.on=false;this.steps_=(this.steps_??0)*same;B.s=(B.s??0)*same;this.lineX=dx;this.lineZ=dz}
      for(const f of this.feet)if(f.mode==='lock'){const d=far(f.P);if(d<.45&&(!B.on||d>far(B)+.04)){B.s=B.on||this.fell>0?this.steps_??0:0;B.x=f.P.x;B.y=f.P.y;B.z=f.P.z;B.r=clamp(d,.08,.34);B.on=true}if(B.on&&Math.abs(B.x-f.P.x)+Math.abs(B.z-f.P.z)<.02){B.edge=!!f.edge;B.y=f.P.y}}
      const x=-far(B);
      for(const f of this.feet){const flies=f.mode==='swing',p=flies?f.spot:f.P;if(!p||!flies&&f.mode!=='lock')continue;const d=far(p);if(d>.02&&d+x>.05&&(!next||d<far(next))){next=p;edge=flies?!!f.way?.on:!!f.edge}}
      if(B.on&&(B.edge||edge||this.fell>0)){
        if(next){const all=x+far(next);if(all>.08)this.steps_=clamp((next.y-B.y)/all,-.85,.85);if(edge||B.edge)this.fell=.33}
        // Round the corner over the foot that bears him, not over it at one blow.
        const {s:a,r}=B,b=this.steps_??0,u=clamp(x,-r,r)+r;goal=B.y+a*Math.min(x,r)+(b-a)*u*u/(4*r)+b*clamp(x-r,0,.9);rate=(a+(b-a)*u/(2*r))*speed;on=1;
      }
      this.fell=Math.max(0,(this.fell??0)-dt);
    }else{if(!this.moving||speed>.1)B.on=false;this.fell=0}
    const w=this.downs.x;
    if(!on&&w<.01){L.y=this.level;L.v=dt>0?clamp((this.level-(this.ramped??this.level))/dt,-3,3):0;this.ramped=this.level;this.sagged=0;this.downs.to(0,9,dt);return}
    this.ramped=this.level;
    const n=Math.max(1,Math.ceil(dt*120-1e-6)),h=dt/n,v0=L.v;if(on&&w<.02)L.r=L.v;
    for(let i=0;i<n;i++){if(on){const W=13,g=goal+rate*(i+1-n)*h;L.r+=(rate-L.r)*(1-Math.exp(-40*h));L.v+=clamp(W*W*(g-L.y)+2*W*(L.r-L.v),-30,60)*h}else L.v+=(36*(this.level-L.y)-12*L.v)*h;L.y+=L.v*h}
    if(dt>0)this.sinks=clamp((v0-L.v)/dt,0,30);
    this.sagged=(L.y-this.level)*clamp(this.downs.to(on,on?14:7,dt));this.level+=this.sagged;
  }
  /**
   * He sees an edge two steps before he is there, and fits his steps to it, as a jumper does: the last foot before it comes down as far from it as the first step
   * over it needs. Asked at every footfall. this.fit: how much longer or shorter his steps are till then; this.coming: the flight, or the one step, before him.
   */
  _approach(s,speed,step,runs){
    this.fit=1;const was=this.coming,out=this.leaves;this.coming=null;this.leaves=false;if(speed<(out?.05:.6)||this.flight||s.aim==null)return;
    if(was?.m===0){this.flight=was.flight;this.felt=.12;return} // that was the step over the edge: he is on the flight
    const k=this.scale,dx=s.vx/speed,dz=s.vz/speed,far=p=>(p.x-s.x)*dx+(p.z-s.z)*dz,L=out?.66*k:step*k;if(out)speed=1.6;let p=-9;for(const f of this.feet)if(f.mode==='lock')p=Math.max(p,far(f.P));if(p<-1)p=0; // both in the air: he counts from his hips
    const y=d=>s.ground(s.x+dx*d,s.z+dz*d),D=.06,end=p+2.2*L+.7;let last=y(p+.02),E=null,r=0;
    for(let d=p+.02+D;d<end;d+=D){const h=y(d);r=h-last;if(Math.abs(r)>.07){if(Math.abs(r)>(r<0&&runs?.52:.42))return;let a=d-D,b=d;for(let i=0;i<4;i++){const m=(a+b)/2;Math.abs(y(m)-h)<.02?b=m:a=m}E=b;break}last=h}
    if(E===null)return;
    const F=this._flight({ground:s.ground,x:s.x+dx*(E-.12),z:s.z+dz*(E-.12),vx:dx*speed,vz:dz*speed},speed,runs),up=r>0,n=up?F?.n??1:1,deep=F?.tread??.30;
    if(!up&&runs&&speed>2.5*k&&(s.wish??9)>JOGS&&!out){
      // Running at a flight that goes down he need not stand near the edge: from anywhere within a leap of it he comes down on the second or third tread. So his stride hardly changes.
      for(const f of this.feet)if(f.mode==='step'||f.mode==='swing'&&(this.phase+f.offset)%1<.3)p=Math.max(p===0?-9:p,far(f.P));if(p<-1)p=0;const most=.21*speed,least=.20,q=(this.phase+(this.nextFoot>0?0:.5))%1,first=(1-q)*2*L+this.contact(step,this.duty)*k-p;
      let m=0,to=0,nat=1,c=9;if(E-p>most+.15)for(let i=1;i<4;i++){const n=first+(i-1)*L,t=clamp(p+n,E-most,E-least)-p,x=Math.abs(Math.log(Math.max(.01,t)/n))+.02*i;if(x<c){c=x;m=i;to=t;nat=n}}
      this.fit=m?clamp(to/nat,.62,1.28):1;this.coming={flight:F,one:F?null:{n:1,rise:-Math.abs(r),tread:.30},up,m,before:m?E-p-to:E-p,x:s.x+dx*E,z:s.z+dz*E,dx,dz};return;
    }
    let before=clamp(speed*(up?.23:.20)-(n-1)*deep-.10,up?.23:.10,.62);
    // An edge as high as two steps, or with ground before it that rises: a step from far off has to climb the slope and the edge in one: the last foot before it stands no lower than a step.
    const top=y(E+.10),high=up&&(r>.25*k||top-y(p)>.30*k),steep=high&&top-y(p)>STEP*k;if(high)while(before>.23&&top-y(E-before)>STEP*k)before-=.03;
    const left=E-before-p;
    // A foot in the air already is not far from where it will land, whatever he sees now.
    let first=L;for(const f of this.feet)if(f.mode==='swing'){const u=f.u??0;first=out?.6*k:Math.max(.6*L,(1-u)*(1-this.duty)*2*L+this.contact(step,this.duty)*k-p)}
    // As many steps before the edge as change his stride least. Down over it he rather takes a short one more than a long one; up, a long one.
    const over=left+before+(up?.16:.12),most=up?1.12:runs?.80:.50,cost=[steep&&left>.2*k?9:Math.abs(Math.log(over/(first*most)))];for(let i=1;i<4;i++)cost.push(Math.abs(Math.log(Math.max(.01,left)/(first+(i-1)*L))));
    const m=cost.indexOf(Math.min(...cost));this.fit=m>0?clamp(left/(first+(m-1)*L),.62,1.28):clamp(over/first,.75,1.1);
    this.coming={flight:F,up,high,m,before,x:s.x+dx*E,z:s.z+dz*E,dx,dz};
  }
  /** How much lower his hips are by now than he thought when he sent this foot on its way: then it would come too high before him, and is sent anew. */
  _sank(f,u){const c=f.sees;if(!c||!f.way?.on||u-c.u<.06)return 0;const s=Math.min(1,(u-c.u)/(1-c.u)),a=s*s,b=a*s;return (c.hy*(2*b-3*a+1)+c.v0*(b-2*a+s)+c.y1*(3*a-2*b)+c.v1*(b-a)-this.y)/this.scale-this.pose.P(f.side+'_Thigh').y}
  _calm(){this.rush=false;for(const f of this.feet)f.next=f.near_=null}
  /**
   * Running down a flight he does not count treads from the foot behind him: he puts each foot where his body will be when it lands, and lands when his body is there.
   * Of the treads before him he takes the one that fits his stride best, two farther down or three, and his legs go as fast as that asks. If none is in time the next one is, and he
   * falls a little farther. Counted from a foot that had come down late every other one was late as well: he left both legs behind him and went down on his knees.
   * f.next: where each foot goes, f.near_: how far before the edge the last one on the level stands. Returns the strides a second.
   */
  _dash(dt,s,speed,beat){
    const k=this.scale,C=this.coming,F=this.flight?(this.flight.rise<0?this.flight:null):C?(C.up?null:C.flight??C.one):this.rush?this.flown_:null,dx=s.vx/Math.max(speed,.01),dz=s.vz/Math.max(speed,.01);
    let on=!!F&&this.moving&&this.gait.x>.5&&(s.wish??9)>JOGS&&this.crouch<.3&&!this.about&&s.aim!=null&&Math.sin(s.aim)*dx+Math.cos(s.aim)*dz>.7&&speed>(this.rush?1.9:2.5)*k&&!(C?.m>1);
    const i=this.nextFoot>0?0:1,f=this.feet[i],g=this.feet[1-i],{ground}=s,rise=Math.abs(F?.rise??.17),far=p=>(p.x-s.x)*dx+(p.z-s.z)*dz,low=g.mode==='lock'?g.P.y:g.mode==='step'?g.lands:g.g0;
    if(!on){this._calm();return beat}
    const D=.03,on_=(s.x*dx+s.z*dz)/D,A=-.30+(Math.ceil(on_)-on_)*D,n=96,cs=Math.cos(this.yaw),sn=Math.sin(this.yaw),rem=1-(this.phase+f.offset)%1,NAT=2.0,Y=this._way??=new Float64Array(n);
    const see=h=>{const o=h.sign*.09*k,x=s.x+o*cs,z=s.z-o*sn;for(let i=0;i<n;i++)Y[i]=ground(x+dx*(A+i*D),z+dz*(A+i*D))};
    // y0: the tread of the other foot, from: where that is; hip: where his hips are when it has landed; left: how much of the stride is left from then on. want: how far before them it lands.
    const pick=(y0,from,hip,left,want)=>{
      let best=null,least=1e9;
      for(let i=4;i<n-7;i++){
        const d=A+i*D;if(d<from+.24)continue;let h=Y[i+1];if(y0-h<.5*rise)continue;
        // A tread, or a slope without an edge.
        let top=-1e9,out=0;const m=(Y[i+6]-Y[i-3])/9;for(let j=i-3;j<=i+6;j++){if(j>i-3)top=Math.max(top,Y[j]);out=Math.max(out,Math.abs(Y[j]-Y[i-3]-m*(j-i+3)))}
        if(out<.02&&m<-.004&&m>-.02)h=Y[i];else if(top>h+.025||Y[i-3]>h+.06||Y[i+4]<h-.035)continue;const drop=y0-h;
        const rate=clamp(left/Math.max(.01,(d-want-hip)/speed),.9,2.8),r=d-hip-speed*left/rate,c=1.2*Math.log(rate/NAT)**2+.6*((r-want)/.10)**2+.5*(Math.max(0,drop-.43)/.17)**2+.12*(Math.max(0,.29-drop)/.17)**2;
        if(c<least){least=c;best=[d,h,rate,r]}
      }
      return best;
    };
    // The place he has in mind already stays, if it is about the same: on the level beyond the flight it would slip along with him.
    const keep=(h,b,hip,left,want)=>{const o=h.next;if(!b||!o||Math.abs(o.y-b[1])>.03)return b;const d=far(o);if(Math.abs(d-b[0])<.12){b[0]=d;b[2]=clamp(left/Math.max(.01,(d-want-hip)/speed),.9,2.8);b[3]=d-hip-speed*left/b[2];b[4]=true}return b};
    const put=(h,b)=>{if(b?.[4])return;if(!b){h.next=null;return}const o=h.sign*.09*k,t=h.next??={x:0,y:0,z:0};t.x=s.x+o*cs+dx*b[0];t.z=s.z-o*sn+dz*b[0];t.y=b[1]};
    // He is down, or what goes down yet is farther before him than he can step. The foot that still comes from the steps lands by the same rule, only no tread is looked for: it goes on into his run.
    const fair=b=>b&&b[3]<STEP*k?b:null;let down=!this.flight&&!C&&low-ground(s.x+dx*.9,s.z+dz*.9)<.5*rise;
    if(!down&&!this.flight&&!C&&!(f.way?.on&&f.passed)){see(f);down=!fair(pick(low,g.mode==='lock'||g.mode==='step'?far(g.P):-.3,0,rem,WANT*k))}
    if(down&&!(this.rush&&f.mode==='swing'&&f.way?.on&&f.next&&f.g0-low>.5*rise)){this._calm();return beat}
    if(!this.rush)this.rate=beat;this.rush=true;this.flown_=F;
    let one=null;
    if(down){
      const rate=clamp(beat,1.6,2.4),hip=speed*rem/rate,d=hip+this.contact(speed/(2*rate*k),this.duty)*k+.06*k;one=keep(f,[d,ground(s.x+dx*d,s.z+dz*d),rate,d-hip],0,rem,d-hip);put(f,one);f.near_=g.near_=g.next=null;
      if(rem>.06)this.rate+=(one[2]-this.rate)*ease(60,dt);f.due=rem/this.rate;g.due=f.due+.5/this.rate;return this.rate;
    }
    if(C&&C.m===1&&(C.who??=f)===f){ // this one still lands before the edge
      const by=speed*rem/2.6;if(far(C)-C.before<by+.10*k)C.before=Math.max(.20,Math.min(C.before,far(C)-by-.10*k));const d=far(C)-C.before,r=this.contact(speed/(2*beat*k),this.duty)*k,rate=clamp(rem/Math.max(.01,(d-r)/speed),.9,2.6);f.next=null;f.near_=d;one=[d,low,rate,d-speed*rem/rate];
    }else{
      f.near_=null;const P=f.way?.on&&f.passed?f.way.to:null,back=g.mode==='lock'||g.mode==='step'?far(g.P):-.3;
      if(P){const d=far(P),want=WANT*k,rate=clamp(rem/Math.max(.01,(d-want)/speed),.9,2.8);one=[d,P.y,rate,d-speed*rem/rate]}
      else{see(f);one=fair(keep(f,pick(low,back,0,rem,WANT*k),0,rem,WANT*k));put(f,one)}
    }
    if(!one){this._calm();return beat}
    g.near_=null;see(g);const at1=one[0]-one[3],two=fair(keep(g,pick(one[1],one[0],at1,.5,WANT*k),at1,.5,WANT*k));put(g,two);
    if(rem>.06)this.rate+=(one[2]-this.rate)*ease(60,dt);f.due=rem/this.rate;g.due=f.due+.5/(two?two[2]:this.rate);return this.rate;
  }
  /** This foot still comes down before the edge that he has seen: so far, in metres, may it be set beyond the place x,z; else a great deal. */
  _short(f,x,z){
    const c=this.coming;if(!(c?.m>0))return 9;const mate=this.feet[f.sign>0?1:0],nth=mate.mode==='swing'&&mate.u>f.u?2:1;
    return nth>c.m||f.way?.on&&!f.heeds?9:(c.x-x)*c.dx+(c.z-z)*c.dz-Math.max(.8*c.before,c.up?.23*this.scale:.08);
  }
  /** He sets off from where he stands on a flight: his hips begin where they are, and he knows the treads before him. */
  _setOffHigh(s){
    const L=this.line??={y:0,v:0,r:0},R=this.stood;if(!this.plan?.spots||this.plan.spots.feet[0].slope||!R)return;
    L.y=this.level;L.v=L.r=R.v;this.downs.set(1);this.fell=.33;this.bore={x:0,y:0,z:0,edge:true,on:false};for(const f of this.feet)f.edge=true;
    const n=Math.hypot(s.vx,s.vz);if(n<.01)return;this.flight=this._flight({...s,x:s.x,z:s.z},n,false);if(this.flight){this.flight.n=1;this.steps.set(1);this.stairs=1;this.tread=this.flight.tread/this.scale;this.felt=.45}
  }
  /** Moves the print of a foot along its own heading. */
  _along(f,d){f.P.x+=Math.sin(f.yaw)*d;f.P.z+=Math.cos(f.yaw)*d}
  update(dt,s){
    const {pose}=this,k=this.scale,{ground}=s;
    this.x=s.x;this.y=s.y;this.z=s.z;this.time+=dt;this.tick=dt;this.ground=ground; // the staff stands on it too
    const speed=Math.hypot(s.vx,s.vz),body=speed/k,mv=this.mv=this.move?.plain?null:this.move,vault=mv?null:s.vault; // a recorded vault is a move like the others
    this.speed=speed;this.crouch=(this.ducks??=new Spring()).to(Number(s.crouch??0),12.5,dt);
    const airborne=!s.grounded;this.airTime=airborne?(this.airTime??0)+dt:0;
    // Off by his own strength, not over an edge or a stair: from the first picture on his feet hold him no more.
    this.leaps=airborne&&(this.leaps||(s.vy??0)>1.2);
    // Where his feet in the air were drawn in the end, whoever led them: there they touch down.
    for(const f of this.feet){if(f.mode==='air')f.A.copy(pose.P(f.side+'_Foot'));else f.flown=null;(f.hung??=new Vector3()).copy(pose.P(f.side+'_Foot')).sub(pose.P(f.side+'_Thigh'));(f.aloft??=new Quaternion()).copy(pose.Q(f.side+'_Foot'))}
    this.air+=((airborne&&this.airTime>.05||vault?1:0)-this.air)*ease(airborne?16:20,dt);

    // ---- heading ----
    // Where he wants to go, not where he is still carried. The hips turn no faster than steps can follow, begin and end softly.
    const held=airborne||vault||mv,wR0=running(this.pace??body),want=s.face??(held?null:s.aim)??(speed>.18?Math.atan2(s.vx,s.vz):null);
    let gap=want===null?0:wrap(want-this.yaw);
    // Nearly right about there are two ways round. He keeps to one: the way he turns already, or away from the foot that lands next.
    if(Math.abs(gap)>2){this.side||=Math.abs(this.spin)>1?Math.sign(this.spin):Math.abs(gap)>2.7?-this._pivot(speed):Math.sign(gap);if(gap*this.side<0)gap+=this.side*TAU}else this.side=0;
    let now=gap;
    // The chase camera can let him turn into the run. In his eyes a
    // backwards stride must keep facing the view, including exactly pi
    // where wrapping the velocity twice could send him a whole turn round.
    if(!s.viewHeld&&speed>1.2*k&&s.aim!=null&&!held){
      const way=wrap(Math.atan2(s.vx,s.vz)-this.yaw),far=mix(Math.PI,.95,smooth(body,1.2,4.4));let off=gap-way;off-=TAU*Math.round(off/TAU);if(Math.abs(off)>2.6&&this.side&&off*this.side<0)off+=this.side*TAU;
      now=way+clamp(off,-far,far);
    }
    if(mv){this.spin=mv.heading()+mv.yaw0-this.yaw;this.yaw+=this.spin;this.spin=dt>0?this.spin/dt:0;gap=mv.goal===undefined?0:wrap(mv.goal-this.yaw)}
    else{
      const most=mix(this.moving?5.8:5.7,5.0,wR0),grow=mix(34,28,wR0),n=Math.max(1,Math.ceil(dt*120-1e-6)),h=dt/n,from=this.yaw;
      for(let i=0;i<n;i++){const g=Math.abs(now),r=Math.sign(now)*Math.min(most,Math.sqrt(1.3*grow*g),9.5*g);this.spin+=clamp(r-this.spin,-grow*h,grow*h);this.yaw+=this.spin*h;now-=this.spin*h}
      gap-=this.yaw-from;
    }
    this.toTurn=gap;
    // The eyes go first, the chest follows them, the hips come last.
    const ahead_=held&&!mv?0:gap;
    this.headTurn.to(clamp(ahead_*.72,-1.05,1.05),17,dt);this.chestTurn.to(clamp(ahead_*.36,-.46,.46),12,dt);
    // Which way he goes, seen from his body: x to his left, z ahead. No way while he stands.
    {const sn=Math.sin(this.yaw),cs=Math.cos(this.yaw),u=speed>1e-4?Math.min(1,body/.45)/speed:0;this.wayX.to((s.vx*cs-s.vz*sn)*u,24,dt);this.wayZ.to((s.vx*sn+s.vz*cs)*u,24,dt)}

    // Weight goes into a turn and against a change of speed.
    const ax=dt>0?(s.vx-(this.vx??s.vx))/dt/k:0,az=dt>0?(s.vz-(this.vz??s.vz))/dt/k:0,sn=Math.sin(this.yaw),cs=Math.cos(this.yaw);this.vx=s.vx;this.vz=s.vz;
    // A recorded move leans by itself.
    {const on=mv||airborne?0:1,l=Math.hypot(ax,az),m=l>10?10/l*on:on;this.pushX.to(ax*m,13,dt);this.pushZ.to(az*m,13,dt);this.castX.to(ax*m,32,dt);this.castZ.to(az*m,32,dt)}
    const fore=this.pushX.x*sn+this.pushZ.x*cs,aside=this.pushX.x*cs-this.pushZ.x*sn;this.fore=fore;this.aside=aside;
    // Who brakes sits down over the foot before him; his trunk does not fall back.
    this.lean=this.leans.to(fore>0?bowed(Math.atan(fore/9.8)*mix(.42,.5,wR0),.32):.05*smooth(-fore,1,5)*(1-this.cut)-this.cut*bowed(Math.atan(-fore/9.8)*mix(.16,.30,wR0),.16),24,dt);
    this.roll=this.rolls.to(bowed(Math.atan(aside/9.8)*mix(.38,.54,wR0),.32),30,dt);
    // Coming to a stand: how hard he is slowed now, and a moment ago. His feet hold first, trunk and arms are carried on.
    {const d=airborne||vault||(mv?mv.act!=='stop':s.aim!=null)?0:clamp(-(ax*sn+az*cs),0,14);this.slowing.to(d,26,dt);this.slowed+=(this.slowing.x-this.slowed)*ease(6.5,dt)}
    // How much of a turn or a brake it is, 0 to 1.
    this.fast=Math.max(body,(this.fast??0)-3.2*dt);
    const brake=speed>.2?-(this.pushX.x*s.vx+this.pushZ.x*s.vz)/speed:0,cutGoal=held||s.aim==null||!this.moving?0:Math.max(smooth(Math.abs(gap),.55,1.7),smooth(brake,2.5,6)*(1-smooth(Math.abs(s.grade??0),.04,.14)*smooth(1.2-Math.abs(gap),0,.4)))*smooth(this.fast,.4,1.3); // slowed by a hill he does not dig his heels in
    this.cut+=(cutGoal-this.cut)*ease(cutGoal>this.cut?16:7,dt);const C=this.cut;
    this._about(dt,s,speed,held,gap);

    // ---- which part of the stride ----
    // The key is let go: he knows at once where he will stand, and his last steps go there (see _halt).
    if(this.stops>0){this.stops+=dt;if(s.aim!=null||mv||airborne||speed<.02||this.stops>.2&&brake<.6)this.stops=0}
    const stops=!mv&&!airborne&&s.aim==null&&this.moving&&speed>.25&&body<2.7&&brake>1.2;
    if(this.stops>0||stops){const way=speed*speed/10.4+.02*speed;this.ahead.set(s.vx/speed*way,0,s.vz/speed*way)}else this.ahead.set(0,0,0);
    const go=mv?!mv.done:stops||this.stops>0?false:s.aim!=null&&!airborne?this.moving||speed>.10:this.moving?speed>.10:speed>.22;
    if(mv){this.moving=true;
      // A recorded stop is over where there are only some centimetres left of its way: the foot behind closes while the trunk is still coming up.
      if(mv!==this._move&&mv.act==='stop'&&!mv.end){const {move}=mv,x=move.value(0,move.time),z=move.value(1,move.time);let t=move.time;while(t>mv.t+.3&&Math.hypot(move.value(0,t-.02)-x,move.value(1,t-.02)-z)<.05)t-=.02;mv.end=t}
      // Out of a stand towards an edge: the recorded steps know nothing of it. He goes on by himself from the first of them.
      if(mv!==this._move&&mv.act==='start'&&mv.move.kind==='run'){const a=mv.goal??s.aim??this.yaw,sx=Math.sin(a),sz=Math.cos(a);let was=ground(s.x,s.z);for(let d=.09;d<2.7;d+=.09){const y=ground(s.x+sx*d,s.z+sz*d);if(Math.abs(y-was)>.07){mv.end=Math.min(mv.move.time,mv.t+.22);break}was=y}}
    }
    if(go&&!this.moving&&!airborne)this._setOff(s);
    if(!go&&this.moving)this._halt(s,stops);
    // While he turns about he is still a man in haste, however slow he is for a moment.
    this.pace=(this.pace??body)+(Math.max(body,.62*this.fast*C)-(this.pace??body))*ease(mix(18,14,C),dt);
    const pace=this.pace;
    // Walking or running: he takes up the one or the other and stays with it for some steps. A corner does not make a runner walk.
    // Out of a stand his first steps are walked, quicker and longer from one to the next, before he falls into a trot.
    this.since=this.moving?(this.since??0)+dt:0;
    if(!this.trots){if(mv?.act==='start')this.hurry=mv.move.kind==='run';this.trots=pace>2.2&&(this.hurry||this.since>.68||pace>2.75||C>.1)}else{this.slows=pace<(this.flight?.n>1&&this.flight.rise<0?1.3:1.95)&&!(C>.10&&this.fast>2.05)?(this.slows??0)+dt:0;if(this.slows>.1||!this.moving)this.trots=false}
    const wR=this.gait.to(this.trots&&!(this.crouch>.5)?1:0,17,dt)*(1-this.crouch),G=this.gaits.at(pace,wR);
    let step=stepAt(body,this.crouch,this.grade=(this.grade??0)+((s.grade??0)-(this.grade??0))*ease(8,dt),wR);
    // A heavy load and a long run shorten his steps, and no two of them are quite alike.
    const bears=s.held?BEARS[s.held]??SOME:FREE,laden=this.laden.to(Math.max(this.load,bears[0]),5,dt),hung=this.hangs.to(bears[0]*bears[1],5,dt),back=this.backs.to(Math.max(this.load,s.held==='pot'?.6:0),5,dt),tired=this.tires.to(this.effort,2,dt);
    // In water to the shin and the knee he lifts his feet out of it, with shorter steps. deep: metres of water where he stands, if hero.js says it.
    // Over the knee the water holds his thighs back: shorter still, slower, knees high, trunk into it, arms lifted out to the sides.
    const deep=s.deep??((s.wading??0)>0?.25+.85*(.5-Math.sin(Math.asin(1-2*clamp(s.wading))/3)):0),wet=this.wets.to(smooth(deep,.04,.34),6,dt)*(1-this.crouch),wades=this.wadings.to(smooth(deep,.24,.60),6,dt)*(1-this.crouch);
    step*=(1-.12*laden)*(1-.05*tired)*(1-.12*wet-.14*wades)*(1+.03*drift(this.time,0));let beat=body/(2*step);
    // As fast as he trots nobody walks with a longer stride: the last steps before the trot come quicker instead.
    if(wR<1){step*=1-.17*(1-wR)*(1-this.crouch)*smooth(pace,1.75,2.4);beat=body/(2*step)}
    // He sees the edge of a flight before he is there: whoever still walks comes to it with short quick steps, not with a lunge.
    const plainly=beat;
    if(this.was_mv&&!mv){this.fell_=this.ended=true;this.leaves=false}this.was_mv=!!mv;
    if(this.fell_&&!(this.leaves&&speed<.05)){this.fell_=false;if(!mv&&!airborne&&this.moving&&!this.about)this._approach(s,speed,step,wR>.5)}if(this.coming&&(s.aim==null||C>.5||this.coming.dx*s.vx+this.coming.dz*s.vz<.8*speed)){this.coming=null;this.fit=1}
    {const fit=this.fits.to(this.flight||!this.moving?1:this.fit??1,22,dt);if(Math.abs(fit-1)>.002){step*=fit;beat=body/(2*step)}}
    if(this.nears>.01&&!this.coming){step*=1-.45*this.nears*(1-wR)*smooth(pace,1.3,2.2);beat=body/(2*step)}
    // On stairs a step is one tread or two, never something in between.
    this.felt=(this.felt??0)-dt;if(this.coming)this.flight=null;else if((speed>.35||this.felt>0&&this.flight)&&s.grounded&&!mv&&this.moving&&C<.4&&(Math.abs(s.grade??0)>.10||this.descent>.12||this.felt>0&&this.flight)){if(this.felt<=0||this.landed&&speed>.35){this.felt=.25;this.flight=this._flight(s,speed,wR>.5)}}else this.flight=null;this.landed=false;
    this.stairs=this.steps.to(this.flight?1:0,this.flight?16:9,dt);
    if(this.flight){const {n,tread}=this.flight;this.tread=(this.tread??step)+(n*tread/k+clamp((this.miss??0)/k,-.14,.14)*.7-(this.tread??step))*ease(14,dt)}
    if(this.stairs>.01&&this.tread){step=mix(step,this.tread,smooth(this.stairs));beat=body/(2*step)}else this.tread=undefined;
    // The place of the foot in the air is chosen: his stride waits for it, or hastens, so that it takes his weight as far before his hips as ever.
    {const t=this.tarry;t.to(this.moving&&!mv?this.keepsTime??1:1,26,dt);if(Math.abs(t.x-1)>.002){beat*=t.x;step/=t.x}this.keepsTime=1}
    if(!mv&&!airborne)beat=this._dash(dt,s,speed,beat);else this._calm();if(this.rush)step=body/(2*beat);
    const fall=this._descent(dt,s,speed),duty=mix(mix(dutyAt(pace,wR),DOWNS(step*k),fall),.64,this.crouch);
    // Turning takes steps of its own: quicker and shorter ones.
    const quick=this.moving&&!mv?Math.max(1.75*C,.26*Math.abs(this.spin)*(1-wR))*(1+1.0*(this.strain??0)):0;
    this.haste=(this.haste??0)+(Math.max(0,quick-beat)-(this.haste??0))*ease(18,dt);
    const own=beat;if(this.haste>.01){beat+=this.haste;step=Math.max(.10,body/(2*beat))}
    this.stride=step*k;this.beats=beat;
    // Whoever faces his way and does not get on is held by something: his stride waits, and the foot in the air goes down beside the other.
    this.pinned=speed<.12&&Math.abs(gap)<.6&&this.moving&&!mv?(this.pinned??0)+dt:0;
    this.waits=(this.waits??0)+((this.pinned>.08?1:0)-(this.waits??0))*ease(this.pinned>.08?9:13,dt);
    if(this.about)beat=this.about.rate;
    if(mv)this.phase=mv.phase();
    else if(this.moving&&!airborne)this.phase=(this.phase+beat*dt)%1;
    // Slowing down, feet stay longer on the ground. A foot that has just left it must not fall back.
    let leap=0;
    // Out of a recorded move: a foot that is in the air behind him has left the ground, whatever the stride says.
    if(this.ended){this.ended=false;if(!mv&&this.moving&&!airborne)for(const f of this.feet){const p=(this.phase+f.offset)%1;if(f.mode==='swing'&&p<duty&&p>.4*duty){const by=duty-p+.004;this.phase=(this.phase+by)%1;this.behind=(this.behind??0)+by;break}}}
    if(!mv&&!this.about&&this.moving&&!airborne&&duty>this.duty){
      let u=1;for(const f of this.feet){const p=(this.phase+f.offset)%1;if(f.mode==='swing'&&f.p0>1&&p>this.duty)u=Math.min(u,(p-this.duty)/(1-this.duty))}
      if(u<1){const by=(duty-this.duty)*(1-u);this.phase=(this.phase+by)%1;this.behind=(this.behind??0)+by;leap=dt>0?by/dt:0}
    }
    // Trunk and arms take such a leap of the feet over a tenth of a second.
    if(!this.moving&&this.coast>.01){this.behind=(this.behind??0)-this.coast*dt;this.coast*=Math.exp(-7*dt)}
    this.behind=(this.behind??0)*(1-ease(this.moving?11:.5,dt));const beatOf=(this.phase-this.behind+3)%1;
    // How fast trunk, arms and the height of the hips go through the stride: letting go of the key, they run out from there.
    if(this.moving&&dt>0){const went=(beatOf-(this.shown??beatOf)+4.5)%1-.5;this.beatNow=clamp(went/dt,0,3)}this.shown=beatOf;
    // A body in quick steps has less time to rise and fall.
    this.leap=(this.leap??0)+(leap-(this.leap??0))*ease(18,dt);this.bob=clamp(this.bobs.to(this.moving?(1-.75*Math.max(this.stairs,fall,this.downs.x))*(Math.min(own,plainly)/Math.max(1e-3,own+(this.haste>.01?this.haste:0)+this.leap))**2*(this.about?.15:1):1-.75*Math.max(this.stairs,this.settles?1:0),this.about?38:this.turned>0?18:50,dt),0,1.1);this.turned=this.about?.4:Math.max(0,(this.turned??0)-dt);
    this.duty=duty;
    if(!this.moving&&!airborne&&!vault&&!mv&&!(this.stops>0)){
      const p=this.plan,to=this.yaw+gap;if(!p||(Math.hypot(p.x-s.x,p.z-s.z)>.05*k||Math.abs(wrap(p.yaw-to))>.2)&&speed<.08&&this.time-p.at>.12)this._settle(ground,s.x,s.z,to);
    }else if(this.moving||airborne||vault)this.plan=null;
    const wMove=this.moving||airborne?smooth(Math.max(body,.95*C),.05,.95):0;this.go=clamp(this.goes.to(wMove,wMove>this.go?26:20,dt));

    // His arms swing with his stride, or hang; when he stops they swing on by themselves until they hang.
    if(!airborne&&!vault){const are=mv?mv.act==='stop'?'rest':'move':this.moving?'stride':'rest';if(are!==this.armsAre){if(are==='rest')this.loose.start(6.4,0,this.hung);else this.loose.start(13);this.armsAre=are}}
    // ---- the joints ----
    const {a,b}=this,list=pose.list,big=clamp(Math.max(step,.6*this.cut)/G.step,.3,1.2);
    this.idle(this.time,a);
    if(this.talking>.001&&(this.act==='listen'?this.listen:this.talk)){(this.act==='listen'?this.listen:this.talk)(this.time,b);for(let i=0;i<a.length;i++)a[i].slerp(b[i],this.talking)}
    this.dip=0;this.landPitch=.18;const px2=this._px2??=[0,0,0,0];
    const sway=this.idle.pelvis,px=this._px??=[0,0,0];
    let side=sway[0],high=sway[1],ahead=0;
    // Trunk and arms go over to the run a little after the legs, and without haste.
    const wT=this.runs.to(wR,mv?40:20,dt),gR=this.go*wT;
    if(this.go>.001){
      G.joints(beatOf,b,wT);G.hips(beatOf,px);
      // In short quick steps arms and trunk swing less about their middle.
      const less=mix(1,big,.8*(1-wT)),hang=this.armsAre==='rest';for(let i=0;i<a.length;i++){if(hang&&this.armed.has(i))continue;if(less<.98)b[i].slerp(this.mean[i],1-less);a[i].slerp(b[i],this.go)}
      side=mix(side,px[0]*this.bob,this.go);// Climbing he stretches the leg behind and stands up on the one before; one tread at a time he hardly sinks on the way down.
      const one=this.ones.to(this.flight?.n===1?1:0,11,dt);if(this.flight){ // no two treads of a real flight are alike: what each of them asks of his hips comes evenly
        const tall=this.flight.rise>0?mix(.865,.885,one):.900-(this.rush?TALL:UNDER)*Math.min(.7,-this.flight.rise/this.flight.tread);if(this.flight.rise>0||this.stairs<.02||this.talls.x<.5)this.talls.set(tall);this.tall=this.talls.to(tall,11,dt)}
      const mid=mix(G.midst,this.tall??G.midst,this.stairs);high=mix(high,mid+(px[1]-G.midst)*this.bob,this.go);ahead=mix(.7,.3,smooth(pace,3.6,6.4))*px[2]*this.bob*this.go;
      // How much lower than now the hips will be, by the table, when the next foot lands, and the pitch of that foot.
      G.foot(0,duty,px2);this.dip=(G.landing-px[1])*this.bob*this.go;this.landPitch=px2[2];
    }
    if(this.go>.001&&!mv){
      const {mean}=this,on=this.go,ways=[[this.right,1],[this.left,2]];
      // The arms swing a little more, a little less, each for itself. Under a load the hips turn less and the shoulders hardly.
      for(const [arm,n] of ways){const by=(.05*drift(this.time,n)-(n===1?.1*this.carries.x:.22*hung))*on;for(const i of arm)a[i].slerp(mean[i],by)}
      const calm=Math.max(.45*laden,.35*this.carries.x)*on;if(calm>.01)for(const i of this.waist)a[i].slerp(mean[i],calm);side*=1+.08*drift(this.time,3)*on;high-=(.028*laden+.008*tired)*on;
    }
    if(this.air>.001){
      const r=smooth(s.vy??0,-2.2,2.6),A=this.keys.rise,B=this.keys.fall,C=this.keys.tuck;
      for(let i=0;i<a.length;i++){q.copy(B[i]).slerp(A[i],vault?1:r);if(vault){const {u,over}=vault;q.slerp(C[i],smooth(u,.04,.28)).slerp(over?B[i]:C[i],smooth(u,.55,.85))}a[i].slerp(q,this.air)}
    }
    if(mv){
      mv.joints(a,this.parts);[side,high,ahead]=mv.hip;
      // The hips of the recording jump about under the change; here they go down in one curve while he brakes, and come up with the last step.
      if(mv.act==='stop'){const u=mv.t/mv.move.time;high=.852-.024*smooth(u,0,.40)+.059*smooth(u,.42,.86);this.idle(this.time,b);for(const i of this.arms)a[i].copy(b[i])}
    }
    // An arm with something in the hand hangs quieter than the free one.
    {const load=.7*this.burden.to(s.held?1:0,7,dt)*this.go;if(load>.01)for(const i of this.bearing)a[i].slerp(this.mean[i],load)}
    this.hip.set(side,high,ahead);if(mv!==this._move){for(const f of this.feet)f.anew=true;this.soft.start(mv?.act==='start'?mv.move.kind==='run'?5.5:8:12,mv?.act==='start'?mv.move.kind==='run'?5.5:8:mv?.act==='stop'?11:12);this._move=mv}
    this.soft.apply(dt,a,this.hip);this.loose.apply(dt,this.armsQ,this.none);
    for(let i=1;i<a.length;i++)list[i].q.copy(a[i]);
    // A landing folds the knees and they push back up.
    const B=this.bounce??130;if(this.gives>.01){const d=this.gives*ease(13,dt);this.gives-=d;this.squashSpeed+=d}this.squashSpeed+=(-this.squash*B-this.squashSpeed*(B<130?2*Math.sqrt(B):17))*dt;this.squash+=this.squashSpeed*dt;
    if(this.squash<0){this.squash=0;this.squashSpeed=Math.max(0,this.squashSpeed)}
    // He sinks over the foot that brakes or turns him: softly down, softly up again.
    const force=Math.hypot(this.pushX.x,this.pushZ.x),sink=Math.max(0,this.weight.to(airborne||mv&&mv.act!=='stop'?0:mv?.055*smooth(this.slowing.x,3,10):.012*smooth(force,1,4)+.075*smooth(force,3,9)*(.4+.6*C),11,dt));
    // Setting off the weight goes ahead of the feet, that is what carries him forward.
    ahead+=this.falls.to(mv||airborne?0:.055*smooth(this.pushX.x*sn+this.pushZ.x*cs,1,6),14,dt);this.hip.z+=this.falls.x;
    const down=Math.max(this.descent,smooth(-(this.grade??0),.12,.5)*this.go)*(1-this.crouch),low=down*.05*(1-this.stairs)+this.crouch*.27+Math.min(B<130?.5:.42,this.squash)+sink;
    list[pose.at.Pelvis].p.copy(list[pose.at.Pelvis].p0);
    // The capsule climbs a stair in jerks. The hips take it as a ramp.
    this.level??=s.y;const lvl=this.level-(this.downs.x>0?this.sagged??0:0);
    // Coming to rest they take the speed they have along, and settle where he is to stand.
    if(this.plan?.spots&&!airborne&&!vault){const R=this.stood??=new Spring();if(!this.settles){this.settles=true;R.x=this.level;R.v=clamp(this.rose??0,-2.6,1.6);this.downs.set(0)}this.level=R.to(this.plan.spots.low,9,dt)}
    else{this.settles=false;this.level=airborne||vault?s.y:clamp(lvl+((s.ramp??s.y)-lvl)*ease(speed>3?16:12,dt),s.y-.36,s.y+.30)}
    this._line(dt,s,speed,airborne||vault||mv);
    if(dt>0){this.rose=(this.level-(this.was_??this.level))/dt;this.was_=this.level}
    pose.refresh();
    const hipY=this.hip.y-low+(this.level-s.y)/k;
    pose.move('Pelvis',v.set(this.hip.x,hipY,this.hip.z));

    // He stands where his foot came down, a hand's breadth from the capsule. Setting off he comes back over it.
    {const {rest}=this;this.restX.to(this.moving||airborne?0:rest.x,8,dt);this.restZ.to(this.moving||airborne?0:rest.z,8,dt);const x=this.restX.x/k,z=this.restZ.x/k;
      if(Math.abs(x)+Math.abs(z)>1e-4)pose.move('Pelvis',v.copy(pose.P('Pelvis')).add(w.set(x*cs-z*sn,0,x*sn+z*cs)))}
    // The hips stay over the way, the feet come down beside it (see _feet); the trunk goes only part of the way with them.
    // The faster he walks, the more he bows into it.
    // Uphill he bends into the slope, on a flight more than on a ramp; downhill he stands up straight, never back.
    const G0=this.grade??0,rake=this.climbs.to(this.moving&&!mv?(G0>0?.105*Math.min(1,G0/.2)+.09*clamp((G0-.2)/.3):-.05*Math.min(1,-G0/.2)*(1-1.6*this.stairs)):0,6,dt)*(1-this.air)*(1-this.crouch);
    if(Math.abs(rake)>1e-3){pose.turn('Pelvis',q.setFromAxisAngle(X,rake*.45));pose.bend('Spine1',X,rake*.3);pose.bend('Spine2',X,rake*.25);pose.bend('Neck',X,-rake*.3);pose.bend('Head',X,-rake*.4)}
    // Slowed hard he sits back over the foot that holds him; then trunk and hips come forward past the feet, once, and settle. Each arm ends its own swing: the one in front falls, the one behind passes the hip and swings on a little.
    {const d=this.slowing.x,after=Math.max(0,this.slowed-.6*d),[t,l,r]=this.sways,big=smooth(this.slowed,.5,3);t.to(-.17*smooth(d,3.5,12)+.10*smooth(after,1,5),11,.62,dt);l.to(.15*Math.min(1,d/13),6.2,.40,dt);r.to(.13*Math.min(1,d/13),6.9,.40,dt);
      if(Math.abs(t.x)>1e-4){pose.move('Pelvis',v.copy(pose.P('Pelvis')).add(w.set(0,0,.22*t.x)));pose.bend('Pelvis',X,t.x*.35);pose.bend('Spine',X,t.x*.25);pose.bend('Spine1',X,t.x*.25);pose.bend('Spine2',X,t.x*.15);pose.bend('Neck',X,-t.x*.4);pose.bend('Head',X,-t.x*.35)}
      for(const [S,a] of [['L',l.x],['R',r.x]])if(Math.abs(a)>1e-4){pose.bend(S+'_UpperArm',X,-a);pose.bend(S+'_Forearm',X,-.55*Math.max(0,a))}}
    // Give the whole swing room to pass the thigh. Pushing the hand out
    // only at contact made it jerk sideways twice a stride.
    // At rest leave room at the elbow for the blouse but let the wrist
    // fall back under it. Follow the gait blend through the last step.
    // The draped mantle has its own elbow and gathering poses. A second
    // swing there lifts the wool away from the knee and exposes the strap.
    const room=pose.wrapped?0:mix(.064,.090+.029*wT,this.go)*(1-this.air)*(1-this.burden.x);
    if(room>.001){
      const tuck=.28*(1-this.go)*room;
      pose.bend('L_UpperArm',Z,room);pose.bend('R_UpperArm',Z,-room);
      pose.bend('L_Forearm',Z,-tuck);pose.bend('R_Forearm',Z,tuck);
    }
    // Tired he lets shoulders and head hang; a load before him he bears against with his back.
    // What hangs from his right hand draws that shoulder down; he leans to the other side against it, and his free arm stands off.
    if(hung>.01){const h=hung*(1-this.air),l=h*(1-.5*this.crouch);pose.move('Pelvis',v.copy(pose.P('Pelvis')).add(w.set(.014*l,0,0)));for(const [n,x] of [['Spine',.030],['Spine1',.036],['Spine2',.026],['Neck',-.045],['Head',-.040]])pose.bend(n,Z,-x*l);pose.bend('R_Clavicle',Z,.07*h);pose.bend('L_Clavicle',Z,.03*h);pose.bend('L_UpperArm',Z,.17*h)}
    {const f=tired*(1-this.air)*(1-this.crouch),b=back*(1-this.air);if(f+b>.01||wet>.01){if(wet>.01){pose.bend('Spine1',X,.04*wet+.05*wades);pose.bend('Head',X,-.05*wades);for(const [S,x] of [['L',1],['R',-1]]){pose.bend(S+'_UpperArm',Z,x*(.13*wet+.26*wades));if(wades>.01){pose.bend(S+'_UpperArm',X,-.05*wades);pose.bend(S+'_Forearm',X,-.44*wades);pose.bend(S+'_Forearm',Z,x*.16*wades)}}}pose.bend('Spine1',X,.05*f-.05*b);pose.bend('Spine2',X,.06*f-.05*b);pose.bend('Neck',X,.03*f+.05*b);pose.bend('Head',X,-.05*f+.04*b)}}
    const on=1-this.air,lean=this.lean*on,roll=-this.roll*on;
    if(Math.abs(lean)+Math.abs(roll)>1e-4){
      // Into a bend he lies over from the ankles: legs and hips all of it, the chest comes up again out of the waist, the head stays level.
      pose.turn('Pelvis',q.setFromAxisAngle(X,lean*.4).multiply(q2.setFromAxisAngle(Z,roll*.95)));
      for(const n of ['Spine','Spine1','Spine2'])pose.bend(n,X,lean*.2);pose.bend('Spine1',Z,-roll*.25);pose.bend('Spine2',Z,-roll*.12);
      pose.bend('Neck',X,-lean*.35);pose.bend('Head',X,-lean*.35);pose.bend('Neck',Z,-roll*.22);pose.bend('Head',Z,-roll*.24);
    }
    // Arms come a little away from the body for balance when he is thrown round.
    if(C>.02)for(const [side,x] of [['L',1],['R',-1]]){pose.bend(side+'_UpperArm',Z,x*(.07+.13*wR)*C);pose.bend(side+'_Forearm',X,-.16*C*(1-wR))}
    // Bent low his arms hang from the shoulders, elbows ready, and do not trail behind him.
    if(this.crouch>.01)for(const S of ['L','R']){pose.bend(S+'_UpperArm',X,-.52*this.crouch);pose.bend(S+'_Forearm',X,-.42*this.crouch)}
    const bow=this.crouch*.62+(B<130?foldOf(this.squash):Math.min(.5,this.squash*1.6));
    if(bow>1e-3){pose.move('Pelvis',v.copy(pose.P('Pelvis')).add(w.set(0,0,-BACK*bow)));pose.bend('Pelvis',X,bow*.45);for(const n of ['Spine','Spine1','Spine2'])pose.bend(n,X,bow*.25);pose.bend('Neck',X,-bow*.45);pose.bend('Head',X,-bow*.45)}
    {const c=this.chestTurn.x,h=this.headTurn.x-c;if(Math.abs(c)+Math.abs(h)>.002){for(const n of ['Spine','Spine1','Spine2'])pose.bend(n,Y,c/3);pose.bend('Neck',Y,h*.42);pose.bend('Head',Y,h*.58)}}
    this._eases(dt,!!(airborne||vault));
    // Past someone in a crowd: that shoulder back, the eyes still ahead.
    if(Math.abs(this.shoulder??0)>.01){const t=this.shoulder;pose.bend('Pelvis',Y,.12*t);pose.bend('Spine',Y,.14*t);pose.bend('Spine1',Y,.18*t);pose.bend('Spine2',Y,.18*t);pose.bend('Neck',Y,-.26*t);pose.bend('Head',Y,-.28*t);pose.bend(t>0?'L_UpperArm':'R_UpperArm',X,-.10*Math.abs(t))}
    // Hard breathing lifts the chest, in time with the mouth. Whoever is spent stoops, hands on his thighs, until he has his breath again.
    if(this.effort>.02){this.airs=((this.airs??0)+dt*(.45+.35*this.effort))%1;const air=this.breathes?.(),br=(air===undefined||air===null?Math.sin(this.airs*TAU):2*air-1)*this.effort*(1+.9*this.stoops.x);this.gasp=br;
      // hero-stand.js breathes for him, tired too, where it is there: one chest, one breath.
      if(!this.stand?.breathe){pose.bend('Spine2',X,-.035*br);pose.bend('L_Clavicle',Z,.035*br);pose.bend('R_Clavicle',Z,-.035*br);pose.bend('Neck',X,.03*br)}}

    this._stoop(dt,s,!!(mv||airborne||vault));
    if(!this.moving&&!mv&&!airborne&&!vault)this.standing?.body?.(pose,dt,this);
    if(mv&&!airborne)this._steps(dt,s,mv);else this._feet(dt,s,{vault,wR,step,duty,beat,big});
    if(dt>0)for(const f of this.feet){const l=f.was_??=new Vector3().copy(f.P),y=f.P.y+f.h*k;(f.pace??=new Vector3()).set(f.P.x-l.x,y-l.y,f.P.z-l.z).divideScalar(dt);l.set(f.P.x,y,f.P.z)}
    if(vault)this._across(vault);
    this._legs(dt,vault);
    if(vault)this._hands(vault);
    this._mantle(dt,wT);
    this._lean(dt);
    this._bear(dt,mv);
    this.gesture?.(pose,dt,this);
    this.jolt?.draw(pose,dt,this); // he ran into something (hero-jolt.js)
    this._gaze(dt,s);
    this.tight=Math.max(gR,this.air*.4);
  }
  /** The fingers, last of all, when everybody who has something for a hand to do has said so. */
  hands(dt){const {pose}=this;pose.slack(this.tight??0);restHands(pose,this.time,this.tight??0,this.jolt?.hero?.embodied?this.jolt.hero.swing??0:0);this.tight=0;pose.settle(dt,this.time,this.moving&&!(this.air>.5)?this.phase:-1)}
  /** On a horse, getting on or off: horse-rider.js. */
  ride(dt,horse,look){this.move=this._move=null;this.soft.forget();ride(this,dt,horse,look)}
  /** The rein in his right hand while the horse walks beside him. */
  leadHand(horse){
    const {pose}=this,b=horse.body,p=v.copy(b.bits[0]).add(b.bits[1]).multiplyScalar(.5*b.root.scale.x).applyQuaternion(b.root.quaternion).add(b.root.position);this.toLocal(p,w);
    const s=pose.P('R_UpperArm'),far=w.sub(s);far.y=Math.min(far.y,-.05);const n=far.length();far.multiplyScalar(Math.min(.40,n*.6)/n);const goal=new Vector3(s.x+clamp(far.x,-.32,-.02),s.y-.27,s.z+clamp(far.z,-.12,.34));
    pose.reach('R',goal,{fingers:v.set(-.35,.1,.9).clone(),thumb:w.set(.1,1,0).clone(),elbow:u3.set(-.4,-1,-.4).clone()});pose.clasp('R',ROPE);
  }
  /**
   * He stops over the foot in front: it stays, the other closes up to it, and the hips come between them.
   * brakes: he is still under way. Then the foot in the air comes down where he will stand, before him, and
   * takes his weight; one that is about to land anyway lands first, and the other goes there.
   */
  _halt(s,brakes=false){
    this.moving=false;const k=this.scale,C=this.cut;this.stops=brakes?1e-6:0;this.coast=this.beatNow??0;this._stand(this.feet[0],true);this._stand(this.feet[1],true);
    let best=null,far=-9;const sn=Math.sin(this.yaw),cs=Math.cos(this.yaw);
    for(const f of this.feet){
      const d=(f.P.x-this.x)*sn+(f.P.z-this.z)*cs,flies=f.mode==='swing';
      if(flies){
        const u=f.u??0;this._pick(f,true);
        if(brakes){
          const left=(1-u)*(1-this.duty)/Math.max(this.beatNow,.6),far=Math.hypot(this.ahead.x,this.ahead.z);
          // On a flight its place is chosen and fits the tread: it ends its way, if that is where he will stand; else it goes where he will.
          if(u>.55&&f.way?.on&&(this.stairs>.25||this.descent>.25)){const {to}=f.way;if(Math.hypot(to.x-s.x-this.ahead.x,to.z-s.z-this.ahead.z)<.30*k){f.mark=(f.mark_??=new Vector3()).set(to.x,0,to.z);f.took=clamp(left,.10,.22)}else f.took=clamp(left+.10,.22,.32)}
          else if(u>.55&&far>.24*k){const on=this.speed*left+.20*k;f.mark=(f.mark_??=new Vector3()).set(f.goal.x+s.vx/this.speed*on,0,f.goal.z+s.vz/this.speed*on);f.took=clamp(left,.10,.22)}
          else f.took=clamp(Math.hypot(f.goal.x+this.ahead.x-f.P.x,f.goal.z+this.ahead.z-f.P.z)/(2.4*k),.20,.32);
        }
        continue;
      }
      if(d>far){far=d;best=f}
    }
    this.rest.set(0,0,0);if(best){this.rest.set(best.P.x-best.goal.x-this.ahead.x,0,best.P.z-best.goal.z-this.ahead.z);const l=this.rest.length(),most=(brakes?.07:.17)*k;if(l>most)this.rest.multiplyScalar(brakes&&l>.2*k?0:most/l)}
    // On a flight he knows now which treads his last steps go to.
    if(this.stairs>.25||this.descent>.25)this._settle(s.ground,s.x+this.ahead.x,s.z+this.ahead.z,this.yaw+(this.toTurn??0));
  }
  // The foot that is further behind goes first.
  _setOff(s){
    this._setOffHigh(s);this.moving=true;this.fell_=this.leaves=true;this.coming=null;this.hurry=false;this.stops=0;this.ahead.set(0,0,0);for(const f of this.feet){f.mark=null;f.mid=false}
    const dx=s.vx,dz=s.vz,n=Math.hypot(dx,dz)||1,back=this.feet.map(f=>((f.P.x-this.x)*dx+(f.P.z-this.z)*dz)/n);
    const [L,R]=back,aloft=this.feet.findIndex((f,i)=>f.flew&&f.mode==='step'&&this.feet[1-i].mode==='lock'),first=aloft>=0?aloft:Math.abs(L-R)>.03?(L<R?0:1):wrap(Math.atan2(dx,dz)-this.yaw)>0?0:1;
    // The other one bears him from now on. If it was only being shifted, a finger's breadth over the ground, it stands where it is; it does not go back after a stride he has not made.
    {const f=this.feet[1-first],y=s.ground(f.P.x,f.P.z);if(f.mode==='step'&&!f.flies&&f.h<.025*this.scale&&Math.abs(f.P.y-y)<.03*this.scale&&Math.hypot(f.goal.x-f.P.x,f.goal.z-f.P.z)<.12*this.scale){f.mode='lock';f.h=f.up=0;f.lands=f.P.y=y}}
    if(this.feet[first].mode==='step')this.feet[first].mode='lock';this.feet[first].mid=this.speed<.8;
    const d0=dutyAt(this.speed/this.scale);
    // From a stand the foot is beside him already: its way through the air begins in the middle.
    // Set off again out of a stop that is not over: trunk and arms go over into it.
    const p=(d0+(this.speed<.8?.30*(1-d0):0)+.012+(first?.5:0))%1;this._keep(p);this.behind=mix(0,this.behind,smooth(this.go??0,0,.12));
  }
  /** +1 if the left foot comes down next, else -1. */
  get nextFoot(){const [L]=this.feet,p=(this.phase+L.offset)%1;return p>.5?1:-1}
  /** The hips pass over a standing foot as far as the joints allow. Then he spins on the ball of it, heel off the ground. */
  _spin(f,dt,ground){
    const t=wrap(f.yaw-this.yaw),over=Math.abs(t)>TWIST;f.up=(f.up??0)+((over?1:0)-(f.up??0))*ease(over?22:9,dt);
    if(over){
      const yaw=this.yaw+Math.sign(t)*TWIST,r=FOOT.ball*this.scale,x=f.P.x+r*(Math.sin(f.yaw)-Math.sin(yaw)),z=f.P.z+r*(Math.cos(f.yaw)-Math.cos(yaw));
      // Beside a riser there is no room to turn on the ball of the foot: it is taken up and set down anew.
      if((f.edge||this.flight||this.plan?.spots)&&this._bites(ground,x,z,yaw,f.P.y,this._bite??={x:0,z:0}))f.wrung=true;
      else{f.P.x=x;f.P.z=z;f.yaw=yaw;f.P.y=this._ground(f,ground)}
    }
    if(f.up>.001)f.a=mix(f.a,Math.min(f.a,-.38),f.up);
  }
  /**
   * Sent back the way he came, u metres a second along his old way: where along it he will be after t seconds (as hero.js pushes him).
   * this.rests: the seconds until he stands still for a moment.
   */
  _braking(u,t=.8,gap=Math.abs(this.toTurn??0)){
    const top=this.about?.top??Math.max(this.fast??0,1.2),h=smooth(top,2.6,4.4),d=1/60;let x=0,T=0,late=Math.max(0,.05-(this.about?.t??0)),turns=Math.max(0,.10-(this.about?.t??0));this.rests=9;
    for(;T<t-1e-6;T+=d){
      const v=Math.abs(u),ready=smooth(Math.cos(gap),-.6,.62),a=(u>0?mix(7.6+2.2*h,10.8+2.2*h,smooth(v,1.2,4.5)):mix(7.6+2*h,5.4,smooth(v,2,6)))*mix(mix(.24,1,ready),1,smooth(v,.5,1.4));
      if(late>0)late-=d;else{u-=a*d;if(u<-top)u=-top}
      if(u<=0&&this.rests>8)this.rests=T;if(turns>0)turns-=d;else gap=Math.max(0,gap-5.3*d);x+=u*Math.min(d,t-T);
    }
    return x;
  }
  /** +1 or -1: the foot that will come down where he is at rest for a moment. It carries the turn, and he turns away from it, over the other one. */
  _pivot(speed){
    this._braking(speed,.8,Math.PI);const a=this.nextFoot,p=(this.phase+(a>0?0:.5))%1,left=(1-p)/Math.max(1.1,this.beats??1.1);
    return this.rests-left<.27||this.rests-left>.47&&speed>5.2*this.scale?a:-a; // out of a sprint he needs a step more to brake
  }
  /**
   * Right about, under way. Not a stride turned round but steps of its own: he brakes on one foot, sets the other across his way before
   * him and turns on the ball of it; the first one, which lies behind him already, is the first on the way back. So no leg has to pass the other while he turns.
   */
  _about(dt,s,speed,held,gap){
    const A=this.about;
    if(A){
      A.t+=dt;
      if(held||s.aim==null||!this.moving||Math.cos(s.aim)*A.z+Math.sin(s.aim)*A.x>-.5||A.t>1.2){this._give();return}
      // Trunk and arms keep time with these steps.
      const x=A.extra?A.t<A.brake?1:2:0,n=x===2||!x&&A.stage?1-A.plant:A.plant,p=(this.phase+this.feet[n].offset)%1;A.rate+=((p<.2&&A.t>.1&&!A.stage&&!x?0:clamp((1-p)/Math.max(.04,(x===1?A.brake:x?A.again:A.stage?A.out:A.land)-A.t),.2,3.5))-A.rate)*ease(32,dt);A.aim=s.aim;return;
    }
    if(held||s.aim==null||!this.moving||speed<.9*this.scale||this.crouch>.3||(this.stairs??0)>.2||Math.abs(gap)<2.1||!this.side)return;
    const x=s.vx/speed,z=s.vz/speed;if(Math.cos(s.aim)*z+Math.sin(s.aim)*x>-.64)return;
    const k=this.scale,plant=this.side>0?1:0,first=this.nextFoot>0?0:1; // 0 left, 1 right
    this._braking(speed);const f=this.feet[first],p=(this.phase+f.offset)%1,left=clamp((1-p)/Math.max(1.1,this.beats??1.1),.07,.24),R=this.rests,one=first===plant,extra=one&&R-left>.45&&speed>5*k;
    if(extra){const again=left+clamp((R-.13-left)*.5,.14,.20);this.about={x,z,yaw:Math.atan2(x,z),aim:s.aim,side:this.side,plant,t:0,u0:speed,top:Math.max(speed,1.2),stage:0,extra,brake:left,again,land:Math.max(again+.15,R-.13),out:9,rate:this.beats??1};return}
    this.about={x,z,yaw:Math.atan2(x,z),aim:s.aim,side:this.side,plant,t:0,u0:speed,top:Math.max(speed,1.2),stage:0,brake:one?0:left,land:one?clamp(R-.16,Math.max(.10,.75*left),Math.max(.16,left)):Math.max(left+.15,R-.15),out:9,rate:this.beats??1};
  }
  /** The stride goes on from there; trunk and arms come after. */
  _keep(p){const by=(p-this.phase+2.5)%1-.5;this.phase=p;this.behind=(this.behind??0)+by}
  /** Thought better of: a foot in the air goes on from where it is, as fast as it is. */
  _give(){this.about=null;for(const f of this.feet){f.mark=null;if(f.mode==='step'){this._pick(f,true);f.took=.24}f.part=undefined}}
  /** still: he stands and goes nowhere. flight: on a stair or rough ground, his places are found. steps: a foot is in the air. spent: 0 to 1, stooping for breath. */
  get stance(){const still=!this.moving&&!(this.air>.05)&&!this.move;return {still,flight:!!this.plan?.spots,steps:this.feet.some(f=>f.mode!=='lock'),turning:Math.abs(this.toTurn??0)>.05,spent:this.stoops.x}}
  /** One foot in such a turn. */
  _aboutFoot(f,i,dt,s,ground){
    const A=this.about,k=this.scale,plant=i===A.plant,fast=smooth(A.u0,1.2,4.2),part=A.extra?plant?0:3:plant?1:A.stage?2:0; // 0, 3: he brakes on it. 1: it carries the turn. 2: the first step back
    if(f.mode==='lock'){
      // The one that is still pushing leaves the ground when the leg is at its end, as in the run.
      const pushes=part===1&&!A.stage||part===3;if(!pushes)f.a+=(0-f.a)*ease(20,dt);f.tipGoal=(f.tipGoal??0)*(1-ease(20,dt));f.tip0=0;this._spin(f,dt,ground);
      const far=f.short>.003||f.spare<.02;
      if(part===1&&A.stage&&f.short>.006){const o=this.feet[1-i],left=o.mode==='step'?Math.max(0,o.took-o.t):0;if(left<.09){o.mark=null;o.part=f.part=undefined;this._keep((2.005-o.offset)%1);this.about=null;return}}
      if(part===0&&(A.extra||!far)||part===1&&(A.stage||!(A.t>=(A.again??A.brake)&&A.t>A.land-.27||far))||part===3&&A.t<A.brake&&!far)return;
      this._pick(f);f.took=part===3?clamp(A.again-A.t,.12,.30):part===1?clamp(A.land-A.t,.14,.34):mix(.27,.22,fast);f.lift=part===1||part===3?.10:mix(.05,.09,fast);if(part!==1&&part!==3){f.took=Math.max(f.took,A.stage?0:A.land-A.t+.18);A.out=A.t+f.took;f.far0=-(A.x*(f.P.x-this.x)+A.z*(f.P.z-this.z))}f.part=part||2;
    }else if(f.mode==='swing'){if(part===0&&!A.brake)A.brake=.12;this._pick(f,true);f.took=clamp((part===1?A.land:part===3?A.again:A.brake)-A.t,.07,.30);f.lift=part===1?.07:.03;f.part=part}
    else if(f.part===undefined)f.part=part;
    f.t+=dt;const u=f.u=clamp(f.t/f.took),e=smooth(u),left=Math.max(0,f.took-f.t),on=f.flies?u*(1-u)*(1-u)*f.took:0,V=f.rate0,n=f.part;
    if(u<.8||!f.mark){ // where his hips will be then, and the foot before them
      const along=this._braking(s.vx*A.x+s.vz*A.z,left),r=along+k*(n===1?mix(.16,.31,fast):n===2?-mix(.15,.20,fast):mix(.14,.29,fast)),side=k*(n===1?.01*f.sign:n===2?-.085*f.sign:.09*f.sign);
      (f.mark=(f.mark_??=new Vector3())).set(this.x+A.x*r+A.z*side,0,this.z+A.z*r-A.x*side);f.far_=Math.hypot(f.mark.x-this.x-A.x*along,f.mark.z-this.z-A.z*along)/k;
    }
    const yaw=n===2?f.fromYaw+A.side*Math.abs(wrap(A.aim+f.sign*.06-f.fromYaw)):A.yaw+A.side*(n===1?1.35:.30),to=f.mark;
    f.P.x=mix(f.from.x,to.x,e)+(on?V.x*on:0);f.P.z=mix(f.from.z,to.z,e)+(on?V.z*on:0);f.yaw=n===2?mix(f.fromYaw,yaw,smooth(u,0,.9)):f.fromYaw+wrap(yaw-f.fromYaw)*e;
    // The free leg does not swing round stretched out: the foot comes in under him, the knee bent, and goes out again the new way.
    if(n===2&&f.far0>.05){
      const h=A.x*(f.P.x-this.x)+A.z*(f.P.z-this.z),q=smooth(u,0,.46),r=(to.x-this.x)*A.x+(to.z-this.z)*A.z,in_=mix(-f.far0,0,q)+Math.min(0,r)*smooth(u,.5,1),by=(in_-h)*smooth(u,.03,.30)*(1-smooth(u,.62,.98));
      f.P.x+=A.x*by;f.P.z+=A.z*by;
    }
    const g=this._ground(f,ground);f.P.y=mix(f.from.y,g,e);f.h=f.lift*Math.sin(Math.PI*u);f.a+=((n===1?.04:.22)*smooth(u,.4,.9)-.35*Math.sin(Math.PI*u)*(1-smooth(u,.3,.7))-f.a)*ease(24,dt);
    if(u>=1){
      f.clear.set();f.part=undefined;f.mark=null;f.p0=2;this._down(f,ground);
      if(n===3){A.extra=false;this._keep((1.01-f.offset)%1)}
      else if(n===1){A.stage=1;this._keep((1.01-f.offset)%1)}else if(n===2){this._keep((1.02-f.offset)%1);this.about=null}
    }
  }
  /** flies: it is in the air already, and goes on from the speed it has. */
  // f.lands: the height of the place it goes to; the other foot counts its treads from there. A step on the spot has one as well: with that of some flight before,
  // the foot of the first step went two treads down behind him.
  _pick(f,flies=false){f.p0=2;f.mode='step';if(flies)f.sent=false;else{this._letgo(f);f.lands=f.P.y}if(!flies)f.a=Math.min(f.a,Math.max(f.pitch??0,-1.1)); // the heel is up already
    f.t=0;f.mark=null;f.flies=flies;f.rate0=flies?this.rateOf(f):null;f.from.copy(f.P);f.from.y+=f.h*this.scale;f.fromYaw=f.yaw;f.lift=.03;f.took=.26}
  rateOf(f){const r=f.rate_??=new Vector3();return r.copy(f.pace??r.set(0,0,0))}
  /** A foot that steps goes over the edges on its way, never through them. most: no higher than for this. */
  _over(f,ground,most,u,dt){
    const k=this.scale,s=Math.sin(f.yaw)*k,c=Math.cos(f.yaw)*k,y=f.P.y+f.h*k;let top=-1e9;for(const d of [-.06,.06,.14,.21]){const g=ground(f.P.x+s*d,f.P.z+c*d);if(g<=most+.02&&g>top)top=g}
    const near=ground(f.P.x+s*.26,f.P.z+c*.26),want=u<.985?Math.max(0,top+.015*Math.sin(Math.PI*u)-y):0,see=u<.8&&near<=most+.02?Math.max(want,near+.02-y):want;
    if(u<=dt/f.took+1e-6)f.hop.set();f.hop.to(see,see>f.hop.x?50:26,dt);f.P.y+=Math.max(want,f.hop.x*(1-smooth(u,.84,1)));
  }
  _down(f,ground){
    // The leg gives under the weight of a man who stops.
    if(this.stops>0)this.gives=clamp(1.25*this.speed,0,1.7);
    if(f.led&&this.moving){const c=this.scale*f.sign*f.led;f.P.x+=c*Math.cos(this.yaw);f.P.z-=c*Math.sin(this.yaw)}f.led=0;
    f.mode='lock';f.wrung=f.flew=false;f.h=f.up=0;f.tip0=0;f.lands=f.P.y=this._ground(f,ground);f.edge=false;
    this.landed=this.fell_=true;this.onStep?.(f.side,this.speed,f.P);
  }
  _feet(dt,s,{vault,wR,step,duty,beat,big}){
    const {ground}=s,k=this.scale,G=this.gaits,F=this._foot??=[0,0,0,0],A=[0,0,0,0],fall=this.descent??0,still=!this.moving,near=G.wide*.01,C=this.cut;
    const airborne=!s.grounded&&(this.air>.5||this.strides)||vault; // the ground is there: down they come in the same picture
    if(this.about&&(airborne||still))this._give();
    if(!airborne&&!still&&!this.about&&this.feet.every(f=>f.mode==='air')){
      // Down again, he goes on from the feet he has: the one before carries, the other lifts. His stride stood still in the air and knows nothing of them;
      // a foot near the end of its swing was thrown half a metre forward in one picture.
      const [a,b]=this.feet,on=f=>f.A.z,front=on(a)>=on(b)?a:b;this._keep((Math.max(this.strides?duty-.47:0,duty*clamp((this.contact(step,duty)-on(front))/Math.max(.05,2*step*duty),.03,.35))-front.offset+1)%1); // the farther before him it comes down, the earlier in his stride; never so early that the other one would have to stand already
    }
    for(const f of this.feet){
      if(airborne){f.mode='air';f.p0=2;f.recoverStep=null;continue}
      if(this.about&&f.mode!=='air'){this._aboutFoot(f,f.sign>0?0:1,dt,s,ground);continue}
      if(f.mode==='air'){ // touch down where the foot is
        this.toWorld(f.A.x,f.A.z,f.P);f.yaw=this.yaw+f.sign*TOE*.6;f.a=0;
        // Out of a leap from the stride only the one before him comes down. The other is still behind him in the air, its heel up, and swings on from there.
        // A running drop also lands on one foot. Locking the raised
        // trailing sandal for one tick makes it dive and then scramble.
        const drop=this.jolt?.drop;
        const trailing=drop?.hero?.embodied&&drop.t<.08&&drop.hard>.35&&this.speed>1.8&&!still;
        if((this.strides||trailing)&&(still?f.A.z<this.feet[f.sign>0?1:0].A.z:(this.phase+f.offset)%1>duty)){
          const a=f.aloft?Math.asin(clamp(v.set(0,0,1).applyQuaternion(q.copy(f.aloft).multiply(this.pose.list[this.pose.at[f.side+'_Foot']].Q0_??=this.pose.list[this.pose.at[f.side+'_Foot']].Q0.clone().invert())).y,-1,1)):0,at=[0,0];let to=clamp(a,-1.45,.3);
          const low=(x,z)=>Math.min(this._ground(f,ground,x,z),this.y+.03*k); // not the ledge he has just leapt off
          this.toWorld(f.A.x,f.A.z,w);const room=this.y/k+f.A.y-low(w.x,w.z)/k-.035;while(ankleAt(to,at,0)[1]>room&&to<0)to=Math.min(0,to+.05); // no steeper than its toes have room
          this.toWorld(f.A.x-Math.sin(f.yaw-this.yaw)*at[0],f.A.z-Math.cos(f.yaw-this.yaw)*at[0],f.P);f.P.y=low(f.P.x,f.P.z);const h=this.y/k+f.A.y-at[1]-f.P.y/k;
          if(h>.03){
            if(trailing)f.recoverStep={vx:s.vx,vz:s.vz};
            f.a=to;f.h=h;f.wrung=f.edge=false;f.up=f.tip0=0;(f.pace??=new Vector3()).set(s.vx,0,s.vz);(f.was_??=new Vector3()).set(f.P.x-s.vx*dt,f.P.y+h*k,f.P.z-s.vz*dt);this._pick(f,true);f.dabs=f.flew=true;continue} // it goes as fast as he does
        }
        this._down(f,ground);f.dabs=true;f.tip0=f.tipGoal=0;f.lays=1; // flat as it came down, not on the tips it left the ground from: its heel comes up again by and by
        if(!still){const p=(this.phase+f.offset)%1;if(p>duty){f.mode='lock'}}
        continue;
      }
      if(still){
        this._goal(f);f.tipGoal=(f.tipGoal??0)*(1-ease(20,dt));f.tip0=0;
        const other=this.feet[f.sign>0?1:0];
        if(f.mode==='swing')this._pick(f);
        if(f.mode==='lock'){
          f.a+=(0-f.a)*ease(16,dt);this._spin(f,dt,ground);
          const d=Math.hypot(f.goal.x-f.P.x,f.goal.z-f.P.z),need=this._amiss(f),od=other.mode==='lock'&&other.goal?this._amiss(other):0;
          if(need>1&&(other.mode!=='step'&&need>=od||this.stops>0&&(f.short>.003||f.spare<.004)&&this.speed>.5)){this._pick(f);f.lift=.045+.05*clamp(d);f.took=clamp(.24+.22*d,.24,.36)*(this.stops>0?.85:1);this.standing?.step?.(f)}
          continue;
        }
        if(this._reach(f,dt,ground))continue;
        f.t+=dt/f.took;const u=clamp(f.t),e=smooth(u),to=f.mark??f.goal,on=f.flies?u*(1-u)*(1-u)*f.took:0,V=f.rate0;
        f.P.x=mix(f.from.x,to.x,e)+(on?V.x*on:0);f.P.z=mix(f.from.z,to.z,e)+(on?V.z*on:0);f.yaw=f.fromYaw+wrap(f.goalYaw-f.fromYaw)*e;
        // The heel comes down first where it comes down before him.
        const lead=((to.x-this.x)*Math.sin(this.yaw)+(to.z-this.z)*Math.cos(this.yaw))/k;
        // Up a step the foot goes up first and then forward, down one forward first; and over the edge between, whatever part of the sole comes to it.
        const g=this._ground(f,ground,to.x,to.z,f.goalYaw),up=smooth(g-f.from.y,.05,.14),low=smooth(f.from.y-g,.05,.14);
        if(up>0){const back=up*(1-smooth(u,.16,.66))*e;f.P.x=mix(f.P.x,f.from.x,back);f.P.z=mix(f.P.z,f.from.z,back)}
        if(low>0){const on=low*(smooth(u,.06,.70)-e);f.P.x+=(to.x-f.from.x)*on;f.P.z+=(to.z-f.from.z)*on}
        f.g=f.lands=g;f.P.y=mix(f.from.y,g,up>0?mix(e,smooth(u,0,.52),up):mix(e,smooth(u,.34,1),low));f.h=f.lift*Math.sin(Math.PI*u);this._over(f,ground,Math.max(f.from.y,g),u,dt);f.a+=(-.35*Math.sin(Math.PI*u)*(1-smooth(lead,.04,.2)*smooth(u,.3,.7))+.27*smooth(lead,.06,.24)*smooth(u,.45,.9)-f.a)*ease(24,dt);
        if(u>=1)this._down(f,ground);
        continue;
      }
      // ---- striding ----
      let p=(this.phase+f.offset)%1;const small=clamp(big,.35,1);
      // A foothold that has gone out of reach is let go early. That swing begins at once and lasts longer.
      if(p<f.p0)f.p0=2;
      if(f.p0>1&&f.mode==='lock'&&p<duty&&(this.close&&p>.4*duty||f.steep>.9&&this.descent>.1&&p>.5*duty&&this.feet[f.sign>0?1:0].mode==='lock'||f.wrung&&this.feet[f.sign>0?1:0].mode==='lock'||this.rush&&!f.near_&&(f.L.z<-clamp(.15/Math.abs(this.steps_||.5),.22,.32)||f.L.z<-.12&&f.high<.52)||f.need>.045&&p>.5*duty||(f.short>.003||wR>.2&&f.spare<this.speed*dt/k*.6)&&p>.3*duty&&f.L.z<0&&!(this.descent>.1)||(f.pitch??0)<-1&&p>.6*duty||f.far>mix(.42,.62,this.cut)*k))f.p0=p;
      if(f.p0<=1)p=duty+(p-f.p0)/(1-f.p0)*(1-duty);
      // The path of this foot at his speed (hero-gait.js). A longer or shorter step than that is the same path, stretched.
      G.foot(p,duty,F);const kw=2*step*duty/G.sweep;A[0]=near;A[1]=F[0]*kw;A[2]=F[1]*mix(.35,1,small);A[3]=F[2]*small;f.tipGoal=F[3]*small;
      if(p>=duty&&this.wets.x>.01){const u=(p-duty)/(1-duty),up=Math.sin(Math.PI*u)**2*this.wets.x;A[2]+=(.105+.095*this.wadings.x)*up;A[3]*=1-.45*up}
      // Going down stairs the ball of the foot lands first.
      const toe=smooth(-(this.grade??0),.12,.45)*(p<duty?1-smooth(p,.02,.17):smooth((p-duty)/(1-duty),.55,.95));
      A[3]=mix(A[3],this.flight?.n===1?-.34:-.48,toe);
      // Going up it is set down flat, and is carried no higher than it must.
      if(this.flight?.rise>0){A[3]=mix(A[3],Math.min(A[3],-.05),this.stairs);A[2]*=1-.55*this.stairs}
      // Behind him the knee goes forward over the toes; the heel comes up only as far as the ankle cannot bend.
      if(p<duty&&A[3]<0&&fall>0)A[3]=mix(A[3],Math.max(A[3],-.42),fall);
      if(fall>0)A[1]+=this.contact(step,duty)-G.contact*2*step*duty/G.sweep;
      if(this.crouch>0){A[0]=mix(A[0],.12,this.crouch);A[2]*=1-.3*this.crouch}
      // The feet go the way he goes, whichever way he faces.
      const tx=this.wayX.x,tz=this.wayZ.x,lx=f.sign*A[0]+A[1]*tx,lz=A[1]*tz;
      const N=this.toWorld(lx,lz,w);
      // Against the push: ahead when he brakes, on the outside of a bend. Only so can he push that way.
      {const g=HIGH/9.8*mix(.42,.50,wR),x=this.castX.x*g,z=this.castZ.x*g,l=Math.hypot(x,z),m=l>1e-4?.24*(1-Math.exp(-l/.24))/l:1;N.x-=f.cx=x*m*k;N.z-=f.cz=z*m*k}
      // He does not reach further than the leg can bear him.
      if(p>=duty){const x=(N.x-this.x)/k,z=(N.z-this.z)/k,l=Math.hypot(x,z),m=Math.max(.42,this.contact(step,duty)+.10),d=.09;if(l>m-d&&x*s.vx+z*s.vz>0){const by=mix(1,(m-d*Math.exp((m-d-l)/d))/l,smooth((p-duty)/(1-duty),.3,.75));N.x=this.x+x*by*k;N.z=this.z+z*by*k}}
      // Turned for where the hips will be when they are over this foot: more outward than inward.
      const over=((p<duty?0:(1-p))+duty*.5)/Math.max(beat,.5),lead=this.toTurn*(1-Math.exp(-4.6*over)),yawN=this.yaw+f.turn.to(clamp(lead,f.sign>0?-.62:-.88,f.sign>0?.88:.62),20,dt)+f.sign*mix(.10,.05,wR);
      // His stride has gone on without a foot that was still in the air: it comes down in a moment, it is not put down at once.
      const H=(f.aims||f.first>.5||f.keeps>.5)&&f.spot&&Math.hypot(f.spot.x-N.x,f.spot.z-N.z)<.45?f.spot:N; // the tread he has chosen
      if(p<duty&&H!==N&&f.mode==='swing'&&!f.sits){f.sits=true;const y=n=>ground(H.x+Math.sin(f.yaw)*n,H.z+Math.cos(f.yaw)*n),d=f.aims?[0,.012,.024,.036,.05].find(d=>!(y(d-.065)>y(d)+.06))??.05:this._tread(ground,H.x,H.z,f.yaw);H.x+=Math.sin(f.yaw)*d;H.z+=Math.cos(f.yaw)*d}
      // Where he will stand in the end, on a whole tread: a late foot goes there and nowhere else, or it sinks through one step and springs up onto the next.
      if(p<duty&&f.mode==='swing'&&f.way?.on){if(this._late(f,dt,yawN,ground))continue;f.a=A[3];f.tip0=0;f.anew=false;f.far=0;continue}
      let ex=H.x,ez=H.z,ey=0;if(p<duty&&f.mode!=='lock'){if(H===N){const d=this._tread(ground,N.x,N.z,f.yaw);ex+=Math.sin(f.yaw)*d;ez+=Math.cos(f.yaw)*d}ey=this._ground(f,ground,ex,ez,f.yaw)}
      if(p<duty?f.mode!=='lock'&&(f.caught!==undefined||Math.hypot(f.P.x-H.x,f.P.z-H.z)>.07*k||f.h>.045||f.aims&&f.P.y-ey>.07):f.mode==='step'&&(f.caught!==undefined||p>duty+.7*(1-duty)&&Math.hypot(f.P.x-N.x,f.P.z-N.z)>.10*k)){
        if(f.caught===undefined){this._pick(f,f.mode==='swing'||f.mode==='step');f.caught=0;f.clear.set();const far=Math.hypot(f.P.x-H.x,f.P.z-H.z);f.took=clamp(far/(4*k),.08,.16);f.lift=.01+clamp(.2*(far-.05),0,.035)}
        f.caught+=dt;const u=f.u=clamp(f.caught/f.took),q=smooth(u),on=u*(1-u)*(1-u)*f.took,V=f.rate0;
        f.P.x=mix(f.from.x,ex,q)+(V?V.x*on:0);f.P.z=mix(f.from.z,ez,q)+(V?V.z*on:0);f.yaw=f.fromYaw+wrap(yawN-f.fromYaw)*q;f.P.y=mix(f.from.y,p<duty?ey:this._ground(f,ground),q);if(this.stairs>.01){const s1=Math.sin(f.yaw),c1=Math.cos(f.yaw);for(const d of [-.045,.06,.13,.19]){const g=ground(f.P.x+s1*d,f.P.z+c1*d);if(g>f.P.y&&g<f.from.y+.03)f.P.y=g}}f.h=f.lift*Math.sin(Math.PI*u);f.a+=(A[3]-f.a)*ease(24,dt);f.t=u;f.far=0;this._round(f,dt);
        if(u<1)continue;f.caught=undefined;
      }else f.caught=undefined;
      if(p<duty){
        f.anew=false;if(f.mode==='lock'&&p>.2*duty)f.dabs=false;if(f.mode!=='lock'){const c=k*f.sign*f.clear.x;f.P.x=N.x+c*Math.cos(this.yaw);f.P.z=N.z-c*Math.sin(this.yaw);f.yaw=yawN;f.clear.set();if(H!==N){f.P.x=H.x;f.P.z=H.z}else this._along(f,f.mode==='swing'&&this.descent>.2&&this.flight?.n===1?f.shift??0:this._tread(ground,f.P.x,f.P.z,f.yaw));f.shift=0;f.count=-1e9;f.aims=false;this._down(f,ground)}
        f.a=A[3];if(f.lays>.01){if(f.a<0)f.a*=1-f.lays;f.lays*=1-ease(13,dt)}f.h=f.tip0=0;this._spin(f,dt,ground);
        f.far=Math.hypot(f.P.x-N.x,f.P.z-N.z);f.goes_=p>.5*duty&&(this.runs?.x??0)>.5&&!fall;
      }else{
        const u=f.u=(p-duty)/(1-duty),old=f.mode==='swing';
        if(!old||f.anew){if(f.flew){f.P.x+=s.vx*dt;f.P.z+=s.vz*dt}f.sits=false;f.first=!old&&f.mid&&!this.about?1:0;f.u0=old||f.mid||u>.08?Math.min(u,.9):0;f.mid=false;f.h0=old||f.dabs?f.h-A[2]:0;f.dabs=false; /* out of a jump into the middle of a stride: up from the ground, not from where the stride would have it */ f.off.set(f.P.x-N.x,0,f.P.z-N.z);f.offYaw=wrap(f.yaw-yawN);f.g0=f.P.y+(f.mode==='step'&&!f.flew?f.h*k:0);f.a0=f.a-A[3];f.tip1=(f.tip??0)-f.tipGoal;
          // The table has him leave the ground from the tips of his toes; whose toes have not bent so far yet begins as much lower.
          f.h1=old||f.mode!=='lock'?0:FOOT.tip*(Math.sin(f.tip??0)-Math.sin(G.foot(duty-.002,duty,this._last??=[0,0,0,0])[3]*small));f.shift=0;f.o.copy(f.P);f.hop.set();f.by=undefined;f.mode='swing';f.age=0;f.slip.set(0,0,0);f.free=old||f.flew;f.flew=false;this._letgo(f);f.passed=f.level_=f.back=false}
        // A foot leaves the ground at rest, however fast he is turning over it.
        else{if(!f.age&&!f.free)f.slip.set((f.last.x-N.x)/dt,wrap(f.last.y-yawN)/dt,(f.last.z-N.z)/dt);f.age+=dt*(1-(this.waits??0))}
        f.last.set(N.x,yawN,N.z);
        const part=clamp((u-(f.u0??0))/(1-(f.u0??0))),fade=1-smooth(part,0,.72),ease0=f.age*Math.max(0,1-part/.72)**2;f.anew=false;
        f.P.x=N.x+f.off.x*fade+f.slip.x*ease0*C;f.P.z=N.z+f.off.z*fade+f.slip.z*ease0*C;f.yaw=yawN+f.offYaw*fade+f.slip.y*ease0;
        // The first step out of a stand goes from where the foot stood straight to where it will bear him, and rests there.
        if(f.first>0){if(this.about||this.cut>.1||this.waits>.1)f.first*=1-ease(16,dt);const l=(1-u)*(1-duty)*2*step*clamp(this.speed/.2)+.8*this.contact(step,duty),T=this.toWorld(f.sign*A[0]+l*tx,l*tz,T0),o=clamp((part-.16)/.84),q=o*o*o*(10-o*(15-6*o)); // first he falls forward, then the foot comes after him
         f.P.x=mix(f.P.x,mix(f.o.x,T.x,q),f.first);f.P.z=mix(f.P.z,mix(f.o.z,T.z,q),f.first)}
        this._round(f,dt);f.a=A[3]+(f.a0??0)*(1-smooth(part,0,f.u0?.8:.3));f.tip0=(f.tip1??0)*(1-smooth(part,0,.2));
        // Look where the foot will land and lift it over what lies between.
        const whole=f.p0<=1?1-f.p0:1-duty,left=(1-u)*whole*2*step*k/Math.max(this.speed,.2),z1=this.contact(step,duty)*k;
        let go=this.speed>.05?z1/this.speed:0;this.fore=z1;
        // On a flight, sent back the way he came: he goes no farther than he needs to stop, and that is where the foot is put.
        let left1=left;f.turns=false;if((this.flight||this.stairs>.01)&&s.aim!=null&&this.speed>.05){const back=-(Math.sin(s.aim)*s.vx+Math.cos(s.aim)*s.vz)/this.speed;if(back>.2){const e=smooth(back,.2,.6);f.turns=true;left1=mix(left,Math.min(left,this.speed/8),e);go*=1-.8*e}}
        let X1=this.x+s.vx*(left1+go),Z1=this.z+s.vz*(left1+go);if(f.first>0){X1=mix(X1,T0.x,f.first);Z1=mix(Z1,T0.z,f.first)}
        if(this._climb(f,dt,s,{part,left,X1,Z1,yaw:yawN,span:whole*(1-(f.u0??0))/Math.max(beat,.3),wR}))continue;
        let miss=this._tread(ground,X1,Z1,f.yaw);if(this.rush&&f.near_!=null)miss=(s.x-X1)*Math.sin(f.yaw)+(s.z-Z1)*Math.cos(f.yaw)+f.near_;else if(this.coming)miss=Math.min(miss,this._short(f,X1,Z1));
        // Down a flight he counts from the foot that bears him: so many treads farther down and no more, wherever before the edge that one stands. He makes up his mind in the first half of the step.
        const mate=this.feet[f.sign>0?1:0];
        if(f.age<=dt||part<.5){f.aims=this.flight?.rise<0&&!this.about;f.count=f.aims?(mate.mode==='lock'?mate.P.y:(mate.mode==='step'||mate.u>u?mate.lands:mate.g0)??1e9)+(this.flight.n+.5)*this.flight.rise:-1e9}
        if(f.count>-1e8){
          const s1=Math.sin(f.yaw),c1=Math.cos(f.yaw),at=d=>ground(X1+s1*(d+.03*k),Z1+c1*(d+.03*k)),level=at(miss),high=f.count-this.flight?.rise;let d=miss;
          if(level<f.count){while(d>-.40&&at(d)<f.count)d-=.03;miss=d+clamp(this._tread(ground,X1+s1*d,Z1+c1*d,f.yaw),-.12,0)}
          else if(level>high&&this.flight?.n===1){while(d<miss+.20&&at(d)>high)d+=.03;if(at(d)<=high)miss=d+clamp(this._tread(ground,X1+s1*d,Z1+c1*d,f.yaw),0,.12)}
          // With his heel clear of the edge from the beginning: or the foot hangs over the upper tread to the last and then drops.
          const y=d=>ground(X1+s1*d,Z1+c1*d);miss+=[0,.012,.024,.036,.05,.06].find(d=>!(y(miss+d-HEEL)>y(miss+d)+.06))??0;
        }
        // Past the middle of the step he no longer thinks better of it: he stays on this side of an edge if he meant to, and does not put his foot over it at the last moment.
        if(f.age<=dt){f.keeps=0;f.kept=false;f.pick=null}
        if(f.aims||this.about||this.speed<.6||Math.abs(this.toTurn)>.7){f.kept=false;f.pick=null;f.keeps*=1-ease(24,dt)}else{
          const s1=Math.sin(f.yaw),c1=Math.cos(f.yaw),g=this._ground(f,ground,X1+s1*miss,Z1+c1*miss,f.yaw),o=f.pick;
          if(o&&(f.kept||part>.5&&Math.abs(g-o.y)>.05)){const d=(o.x-X1)*s1+(o.z-Z1)*c1;f.kept=d<miss&&d>-.27*k;if(f.kept)miss=d}
          if(!f.kept){const p=f.pick??={x:0,y:0,z:0};p.x=X1+s1*miss;p.z=Z1+c1*miss;p.y=g}
          f.keeps+=((f.kept?1:0)-f.keeps)*ease(24,dt);
        }
        f.shift=(f.shift??0)+(miss-(f.shift??0))*ease(f.first>0||f.kept?mix(14,60,part):f.aims?mix(14,30,1-wR):14,dt);if(u<.8)this.miss=miss;this._along(f,f.shift*smooth(part,.1,.9));
        // Another tread than he thought: the foot is led there.
        const g2=f.lands=this._ground(f,ground,X1+Math.sin(f.yaw)*f.shift,Z1+Math.cos(f.yaw)*f.shift,f.yaw);f.goes??=new Spring();if(f.age<=dt||f.by===undefined)f.goes.set(g2);const g1=f.goes.to(g2,46,dt),rise=this.stairs*smooth(g1-f.g0,.05,.12),high=smooth(g1-f.g0,.30,.58),base=mix(f.g0,g1,g1>f.g0?smooth(part,.14*high,mix(mix(.62,.44,rise),.72,high)):smooth(part,.12,.98));
        // Down a flight, or off a step, the heel does not fly up behind him: the foot goes no higher than the edge asks, forward over it, and down with him.
        const low=f.low=smooth(f.g0-g1,.07,.15);
        if(low>0){
          const sx=s.vx/Math.max(this.speed,.2),sz=s.vz/Math.max(this.speed,.2),all=(X1-f.o.x)*sx+(Z1-f.o.z)*sz,now=(f.P.x-f.o.x)*sx+(f.P.z-f.o.z)*sz,by=(all*smooth(part,0,1.0)-now)*low*(1-smooth(part,.8,1))*clamp(this.speed/.4);f.P.x+=sx*by;f.P.z+=sz*by;
          const on=low*smooth(part,0,.10);A[2]=mix(A[2],.050*Math.sin(Math.PI*Math.min(1,part*1.5))**2,on);f.a=mix(f.a,mix(f.a0+A[3],-.34,smooth(part,0,.42)),low);
        }
        A[2]*=1-.75*Math.max(rise,high)*smooth(part,.02,.24);
        // Up a flight a foot goes up first and then forward, toes raised: they stand close before the next riser.
        if(rise>.01){const s1=Math.sin(f.yaw),c1=Math.cos(f.yaw),q=(f.P.x-f.o.x)*s1+(f.P.z-f.o.z)*c1,hold=q>0?q*rise*(1-smooth(part,.10,.72)):0;f.P.x-=s1*hold;f.P.z-=c1*hold;f.a=mix(f.a,Math.max(f.a,-.12),rise*smooth(part,.05,.34));A[2]+=rise*.055*smooth(part,.35,.62)*(1-smooth(part,.70,1))} // and comes down on the tread from above
        // The nearer the ground, the more he goes for the place he has chosen.
        if(f.aims||f.keeps>.01){const q=smooth(part,.45,.95)*(f.aims?1:f.keeps);f.P.x=mix(f.P.x,X1+Math.sin(f.yaw)*f.shift,q);f.P.z=mix(f.P.z,Z1+Math.cos(f.yaw)*f.shift,q)}
        // Carry the trailing ankle forward at the approach velocity
        // before bringing it into the braking stride. The normal tread
        // and toe checks below still clear any change of level.
        if(f.recoverStep){
          const r=f.recoverStep;
          if(part>=.89||this.jolt.drop.t>.42)f.recoverStep=null;
          else{
            const k=1-smooth(part,0,.89);
            f.P.x=mix(f.P.x,f.o.x+r.vx*f.age,k);
            f.P.z=mix(f.P.z,f.o.z+r.vz*f.age,k);
            A[2]+=.049*Math.sin(Math.PI*part)**2;
          }
        }
        // Middle and heel, where they are with the heel up, ball, and the tips of the toes.
        const over=d=>ground(f.P.x+Math.sin(f.yaw)*d,f.P.z+Math.cos(f.yaw)*d),up=Math.max(0,-f.a),cu=Math.cos(up),su=Math.sin(up),by=Math.hypot(f.P.x-f.o.x,f.P.z-f.o.z),fast=Math.max(0,(by-(f.by??by))/dt),far=.215+fast*.055,front=over(.17),ahead=over(far),back=over(.138-(up>.02?.200:.228)*cu);f.by=by;
        // Three places tell whether there is an edge at all; only then he feels for the others.
        const edge=this.stairs>.01||Math.abs(s.grade??0)>.02||Math.max(Math.abs(front-base),Math.abs(ahead-base),Math.abs(back-base))>.03,here=edge?Math.max(front,back-.193*su*k,over(.138-.138*cu)-.138*su*k,over(.12),over(.215)):Math.max(front,back-.193*su*k);
        // Where the hips will have to be when this foot takes the weight.
        {const p=f.spot??={x:0,y:0,z:0};p.x=X1+Math.sin(f.yaw)*f.shift;p.y=g1;p.z=Z1+Math.cos(f.yaw)*f.shift}const T=this.toLocal(v.set(X1+Math.sin(f.yaw)*f.shift-s.vx*left-f.cx,g1,Z1+Math.cos(f.yaw)*f.shift-s.vz*left-f.cz),w);f.reach=T.z;f.out=T.x;f.fall=(g1-this.level)/k-Math.min(clamp(this.grade??0,-.7,.7),-.4*this.descent)*this.speed*left/k;f.near=u;
        f.h=Math.max(0,A[2]*(f.first>0?mix(1,smooth(part,0,.26),f.first):1)+(f.h0??0)*fade);f.under=(f.h1??0)*(1-smooth(part,0,.14));
        // Over an edge he carries it clear, the more so with the toes hanging, and once past it lets it sink, not fall.
        {const top=Math.min(here,base+.35),free=(.028+.045*smooth(-f.a,.2,.8))*smooth(top-base,.01,.05),want=Math.max(0,top+free-base-f.h*k);
          // He sees the edge before the toes are there, and lifts them in time.
          const soon=edge&&part<.8&&fast>.3?Math.min(Math.max(over(.215+fast*.028),ahead),g1+.02):-1e9,see=Math.max(want,soon+.028-base-f.h*k);
          f.hop.to(see,see>f.hop.x?55:26,dt);const hop=Math.max(want,f.hop.x*(1-smooth(part,.82,1)));f.P.y=base+hop}
        if(this.waits>.001){const e=smooth(this.waits);this._stand(f);f.P.x=mix(f.P.x,f.goal.x,e);f.P.z=mix(f.P.z,f.goal.z,e);f.h*=1-e;f.a*=1-e;f.P.y=mix(f.P.y,ground(f.P.x,f.P.z),e)}
      }
    }
  }
  _letgo(f){if(f.way)f.way.on=false;f.sent=false}
  /** Where a foot in the air comes down on a flight or beyond an edge: near X1,Z1, whole on a tread, and no more treads from the other foot than one step takes. */
  _foothold(f,s,X1,Z1,yaw,W){
    const {ground}=s,k=this.scale,s1=Math.sin(yaw),c1=Math.cos(yaw),mate=this.feet[f.sign>0?1:0],F=this.flight??this.coming?.flight,up=F?.rise>0,rise=Math.abs(F?.rise??.17),n=this.flight||up?F?.n??1:1; // the first step down is one tread, however fast he is
    const base=(mate.mode==='lock'?mate.P.y:mate.mode==='step'||mate.u>f.u?mate.lands:mate.g0)??f.g0,hi=base+(F?(up?n+.5:.5)*rise:.40*k),lo=base-(F?(up?.5:n+.5)*rise:f.turns?.26*k:.45*k);
    if(this.rush&&f.next&&!f.turns){
      W.x=f.next.x;W.z=f.next.z;W.y=f.next.y;if(mate.mode==='lock'){const n=this._apartOf(W,yaw,mate),by=clamp(.105-f.sign*n.x,0,.12)*k*f.sign;W.x+=by*Math.cos(this.yaw);W.z-=by*Math.sin(this.yaw)}
      W.d=0;this._fit(f,ground,W,yaw);return W;
    }
    const at=d=>Math.max(ground(X1+s1*(d-.05*k),Z1+c1*(d-.05*k)),ground(X1+s1*(d+.12*k),Z1+c1*(d+.12*k))),fits=(d,way)=>d+this._tread(ground,X1+s1*d,Z1+c1*d,yaw,way);
    let d=fits(0,0),y=at(d);const short=this._short(f,X1,Z1);if(d>short)y=at(d=short);
    // And the step that is to take him up over it does so: it does not come down once more with the toes against the stone.
    {const c=this.coming;if(c?.high&&c.m===0&&!f.turns&&!(mate.mode==='swing'&&mate.u>f.u)){const over=(c.x-X1)*c.dx+(c.z-Z1)*c.dz+.13*k;if(d<over&&d>over-.45*k)y=at(d=fits(over,1))}}
    if(y>hi||y<lo){const bad=y>hi?d=>at(d)>hi:d=>at(d)<lo;const way=f.turns&&(at(d+.34)-at(d-.34))*(y>hi?-1:1)>.05?1:-1,d0=d;while(Math.abs(d-d0)<.9&&bad(d))d+=.02*way;d=fits(d,way); // turning about, forward may be up again
      // Going on over rough stone he does not set it down behind him: rather a high step, as high as his knee, where he wanted to be or near it.
      if(y>hi&&d<d0-.25&&!f.turns&&s.aim!=null&&this.speed>.8*k){const o=this._high??={x:0,y:0,z:0};let c=null,least=1e9;for(let i=0;i<25;i++)for(const e of i?[d0+.02*i,d0-.02*i]:[d0]){const h=at(e),cost=.02*i+1.2*Math.max(0,h-base-.45*k);if(cost>=least||h>base+REACHUP*k||h<base-.05)continue;o.x=X1+s1*e;o.z=Z1+c1*e;o.y=h;if(this._fit(f,ground,o,yaw)){c=e;least=cost}}if(c!==null)d=c}
      // Off a ledge higher than a step: one foot goes to the edge, and the other one down after him. Were it to stand beside the first, he would leave both behind,
      // and just so if his body is .6 m past the edge by the time the foot is there.
      if(y<lo&&!F&&!f.turns&&s.aim!=null&&this.speed>.5){const P=mate.mode==='lock'?mate.P:mate.way?.on?mate.way.to:null;if(bad(d)||d<-this.fore-.6*k||P&&(X1+s1*d-P.x)*s.vx+(Z1+c1*d-P.z)*s.vz<.2*k*this.speed)d=d0}}
    // On a flight every step takes him on by a tread, or he would mark time.
    else if(this.flight&&s.aim!=null&&(up?y<base+.5*rise:y>base-.5*rise)){const next=up?d=>at(d)>=base+.5*rise:d=>at(d)<=base-.5*rise;let e=d;while(e<d+.62*k&&!next(e))e+=.02;if(next(e))d=fits(e,1)}
    // With his heel clear of the edge behind it from the beginning.
    if(!(y>f.g0+.05)){const y=d=>ground(X1+s1*d,Z1+c1*d);d+=[0,.012,.024,.036,.05,.06].find(e=>!(y(d+e-HEEL)>y(d+e)+.06))??0}
    W.x=X1+s1*d;W.z=Z1+c1*d;
    // Side by side the two feet have room for each other: on treads he does not walk on a line.
    if(mate.mode==='lock'){const n=this._apartOf(W,yaw,mate),by=clamp(.105-f.sign*n.x,0,.12)*k*f.sign;W.x+=by*Math.cos(this.yaw);W.z-=by*Math.sin(this.yaw)}
    W.y=this._ground(f,ground,W.x,W.z,yaw);W.d=d;this._fit(f,ground,W,yaw)||this._fit(f,ground,W,yaw,ground(W.x,W.z));return W;
  }
  /** The nearest place to W, within a span, where this foot lies whole on a tread of that height as it is turned, and not on the foot he stands on. */
  _fit(f,ground,W,yaw,y=W.y){
    const g=this.feet[f.sign>0?1:0],on=g.mode==='lock',o=this._spot??={x:0,z:0};let best=null,least=1e9,to=0;
    for(const way of WAYS){
      const d=way[2];if(d>=least)break;o.x=W.x+way[0];o.z=W.z+way[1];const l=lies(ground,o.x,o.z,yaw,this.scale);if(!l||Math.abs(l.y-y)>.05)continue;let c=d+(d?.02:0)+.04*l.over;
      if(on){const n=this._apartOf(o,yaw,g);c+=1.5*Math.max(0,(n.wide+.02)*(1-smooth(Math.abs(n.z),.20,.30))-f.sign*n.x)}
      if(c<least){least=c;best=way;to=l.y}
    }
    if(!best)return false;W.x+=best[0];W.z+=best[1];W.y=to;return true;
  }
  /** Two soles in his own sight: how far the middle of the one lies from that of the other, and half as wide as they lie across his way. */
  _apartOf(P,yaw,g){
    const o=this._gap??={x:0,z:0,wide:0},a=this.toLocal(P,v),b=this.toLocal(g.P,u3),pa=wrap(yaw-this.yaw),pb=wrap(g.yaw-this.yaw);
    o.x=a.x+.06*Math.sin(pa)-b.x-.06*Math.sin(pb);o.z=a.z+.06*Math.cos(pa)-b.z-.06*Math.cos(pb);o.wide=.055+.065*(Math.abs(Math.sin(pa))+Math.abs(Math.sin(pb)));return o;
  }
  /** Which way the stone is that a sole at x,z would stand in, at its edges or its tip: a level direction in out, true if there is any. */
  _bites(ground,x,z,yaw,y,out,by=.035){
    const k=this.scale,s=Math.sin(yaw)*k,c=Math.cos(yaw)*k;let a=0,b=0;
    for(const [d,o] of SOLE){const px=s*d+c*o,pz=c*d-s*o;if(ground(x+px,z+pz)>y+by){a+=px-s*.07;b+=pz-c*.07}}
    const l=Math.hypot(a,b);if(l<1e-6)return false;out.x=a/l;out.z=b/l;return true;
  }
  /** Is there an edge on the way from here to there? A slope has none. */
  _edged(ground,x0,z0,x1,z1){
    const l=Math.hypot(x1-x0,z1-z0),D=l+.2,n=Math.ceil(D/.06),dx=(x1-x0)/Math.max(.01,l),dz=(z1-z0)/Math.max(.01,l);let was=ground(x0,z0);
    for(let i=1;i<=n;i++){const g=ground(x0+dx*D*i/n,z0+dz*D*i/n);if(Math.abs(g-was)>.05)return true;was=g}return false;
  }
  /** The way of a foot from where it is, as fast as it is, to a place: see hero-swing.js. u: how much of the swing is over, T: seconds of a whole one. */
  _send(f,to,u,T,{yaw,aim,lands,ground}){
    const W=f.way??=new Swing(),k=this.scale,o=this._from??={p:{x:0,y:0,z:0},v:{x:0,y:0,z:0}};
    let acc=null;const was=W.on;
    if(W.on){const by=T/(W.T||T);if(this.rush&&f.next&&W.u>W.u0+.02&&W.u<1){acc=this._acc??={x:0,z:0};W.at(W.u-.01);acc.x=-W.v.x;acc.z=-W.v.z;W.at(W.u+.01);acc.x=(acc.x+W.v.x)*100*by*by;acc.z=(acc.z+W.v.z)*100*by*by}else W.at(Math.min(1,W.u));o.p.x=W.p.x;o.p.y=W.p.y;o.p.z=W.p.z;o.v.x=W.v.x*by;o.v.y=W.v.y*by;o.v.z=W.v.z*by}
    else{const c=f.mode==='step'&&f.flies||f.mode==='swing'&&(f.free||u>.02)?T:0;o.p.x=f.P.x;o.p.y=f.P.y+f.h*k;o.p.z=f.P.z;o.v.x=c*(f.pace?.x??0);o.v.y=c*(f.pace?.y??0);o.v.z=c*(f.pace?.z??0);
      if(c&&f.was_){const t=this.tick;o.p.x=f.was_.x+t*f.pace.x;o.p.y=f.was_.y+t*f.pace.y;o.p.z=f.was_.z+t*f.pace.z} // from where it was seen last
      // A leg that was too short for its stride was drawn nearer than that, and went with his hips. And a foot in the air that goes backwards has only changed hands, from the
      // recorded set-off to his own stride: sent on at that speed it flew up behind him as high as his hips.
      const back=c&&f.was_&&this.rush&&f.next&&f.pace.x*(this.vx??0)+f.pace.z*(this.vz??0)<0;if(back){o.p.x=f.was_.x;o.p.y=f.was_.y;o.p.z=f.was_.z}
      if(this.rush&&f.next&&(back||f.short>.02)&&f.gone){const g=f.gone,cs=Math.cos(this.yaw)*k,sn=Math.sin(this.yaw)*k;o.p.x-=g.x*cs+g.z*sn;o.p.y-=g.y*k;o.p.z-=g.z*cs-g.x*sn;o.v.x=T*(this.vx??0);o.v.z=T*(this.vz??0);o.v.y=0;f.a=f.pitch??f.a}}
    const H=this.pose.P(f.side+'_Thigh'),h=this.toWorld(H.x,H.z,this._hipAt??={x:0,z:0}),hx=h.x,hz=h.z,hy=this.y+H.y*k,vx=this.vx??0,vz=this.vz??0,vy=clamp(this.rose??0,-2,2),rest=(1-u)*T,dash=this.rush&&f.next;
    // Running down he knows how high his hips will be when this foot lands.
    const y1=to.y+.75*k,v0=vy*rest,v1=-rest*Math.hypot(vx,vz)*Math.abs(this.flown_?.rise/this.flown_?.tread||0),deep=(s,out)=>{const a=s*s,b=a*s;out.x=hx+vx*rest*s;out.z=hz+vz*rest*s;out.y=hy*(2*b-3*a+1)+v0*(b-2*a+s)+y1*(3*a-2*b)+v1*(b-a)};
    if(dash)Object.assign(f.sees??={},{u,hy,v0,y1,v1});
    W.start({p:o.p,v:o.v,acc,u,to,leaves:!f.free,thigh:!!dash,tuck:dash?-.45:mix(-.5,to.y<f.P.y-.05?-1.3:-1.5,smooth(this.speed/k,1.4,4.4)),a:was?W.a:f.mode==='lock'||u<.02?Math.min(f.a,Math.max(f.pitch??f.a,-1.1)):f.a,aim,lands,yaw,ground,k,reach:REACH*k,fold:FOLD*1.05*k,hip:dash?deep:(s,out)=>{out.x=hx+vx*rest*s;out.z=hz+vz*rest*s;out.y=hy+vy*rest*s}});
    W.T=T;W.u=u;W.yaw0=f.yaw;W.at0=u;return W;
  }
  _drawn(f,yaw,ground){
    const W=f.way,k=this.scale,p=W.at(W.u);f.P.x=p.x;f.P.z=p.z;f.a=W.a;f.yaw=W.yaw0+wrap(yaw-W.yaw0)*smooth(W.u,W.at0,mix(W.at0,1,.9));
    const h=clamp(p.y-Math.max(ground(p.x,p.z),ground(p.x+.12*k*Math.sin(f.yaw),p.z+.12*k*Math.cos(f.yaw))),0,.1);f.h=h/k;f.P.y=p.y-h;f.under=0;f.low=0;f.hop.set();
  }
  /**
   * On a flight, and wherever there is an edge between here and there, the whole way of the foot is planned. Until it passes the leg he stands on he may
   * think better of it, and then it goes on from where it is; after that its tread is fixed. True if the foot goes by such a plan.
   */
  _climb(f,dt,s,{part,left,X1,Z1,yaw,span,wR}){
    const {ground}=s,k=this.scale,mate=this.feet[f.sign>0?1:0],C=f.cand??={x:0,y:0,z:0,d:0};let W=f.way,turned=false;
    if(this.waits>.05||this.about){this._letgo(f);return false}
    if(this.rush&&f.near_!=null&&!W?.on)return false;
    // Running down, a foot goes by the seconds it still has: the beat changes with every landing, and it is not to jump with it.
    const own=this.rush&&f.next;if(own){left=Math.max(f.due,1e-3);part=W?.on?W.u+(1-W.u)*Math.min(1,dt/(left+dt)):Math.min(part,.5);span=left/Math.max(.02,1-part);X1=s.x+s.vx*left;Z1=s.z+s.vz*left}
    if(!W?.on){
      const flight=this.flight&&this.stairs>.01,plain=!flight&&Math.abs(s.grade??0)<.02,edge=this.coming?.high?this.coming:null;
      // He counts his steps to a high edge anew at every footfall, and then the other foot is in the air already: the one that is to go over it, or to stop short of it, thinks again.
      const his=!!edge&&!(mate.mode==='swing'&&mate.u>f.u)&&(edge.m===0||this._short(f,X1,Z1)<.10*k)&&part<.65;
      if(part>.7||plain&&part>0&&f.level_&&!f.turns&&!his&&!(this.rush&&f.next))return false;
      // The last foot before a high edge goes to its place there by a plan too: led to it only little by little, it came down with the toes in the stone.
      f.heeds=!!edge&&this._short(f,X1,Z1)<(his?.10*k:.02);
      this._foothold(f,s,X1,Z1,yaw,C);const e=Math.abs(C.y-f.g0)>.055||flight;f.level_=!e&&plain&&!f.heeds;
      if(!f.turns&&!f.heeds&&(!e&&plain||!this._edged(ground,f.P.x,f.P.z,C.x,C.z)))return false;
    }else{
      // Past the other leg?
      if(!f.passed&&(part>.52||mate.mode==='lock'&&(f.P.x-mate.P.x)*s.vx+(f.P.z-mate.P.z)*s.vz>0&&part>.2))f.passed=true;
      // Sent back the other way he does not go on up to where he meant to be.
      if(f.passed&&!f.back&&part<.8){
        const v=this.speed,n=s.aim!=null?1:v>.05?1/v:0,x=s.aim!=null?Math.sin(s.aim):s.vx*n,z=s.aim!=null?Math.cos(s.aim):s.vz*n,on=v/16;
        if(n&&(W.to.x-s.x-s.vx*on)*x+(W.to.z-s.z-s.vz*on)*z<-.32*k){f.back=true;f.passed=false}
      }
      if(!f.passed)this._foothold(f,s,X1,Z1,yaw,C);
      // He has turned meanwhile: the same tread, but out of the riser.
      else if(Math.abs(wrap(yaw-(f.yaw1??yaw)))>.06){C.x=W.to.x;C.z=W.to.z;C.y=W.to.y;const fits=this._fit(f,ground,C,yaw);if(fits)f.yaw1=yaw;if(fits&&Math.hypot(C.x-W.to.x,C.z-W.to.z)>.01)turned=true;else{C.x=W.to.x;C.y=W.to.y;C.z=W.to.z}}
      if(f.passed)yaw=f.yaw1+clamp(wrap(yaw-f.yaw1),-.06,.06); // no farther than there is room for his toes
    }
    // Sent to this side of the edge, and now he counts one step less to it: it goes over.
    const other=f.heeds&&W?.on&&!f.passed&&!(this.coming?.m>0);if(other)f.heeds=false;
    const moved=W?.on?Math.hypot(C.x-W.to.x,C.z-W.to.z):9;
    // The next tread instead is no reason to think again, or he would waver between two. But turning about he does not go on to one behind him.
    if(!W?.on||turned||other&&moved>.02||(this.rush&&f.next?part<.7&&(moved>.02||Math.hypot(X1-f.x1,Z1-f.z1)>.09||this._sank(f,part)>.035):!f.passed&&(moved>.02||Math.abs(C.y-W.to.y)>.03)&&!(Math.abs(C.y-W.to.y)>.05&&Math.hypot(X1-f.x1,Z1-f.z1)<.15&&!(f.turns&&moved>.3*k)))){
      const up=C.y>f.g0;W=this._send(f,C,W?.on?W.u:part,span,{yaw,ground,aim:up?-.10:-.30,lands:up?mix(-.03,-.14,wR):this.flight?.n===1||!this.flight?-.34:-.44});f.x1=X1;f.z1=Z1;f.yaw1=yaw;
    }
    {const v=Math.max(.2,this.speed);W.d=((W.to.x-X1)*s.vx+(W.to.z-Z1)*s.vz)/v}const u0=part;
    W.T=span;W.u=Math.max(W.u,part);this._drawn(f,yaw,ground);this._round(f,dt);f.tip0=(f.tip1??0)*(1-smooth(part,0,.2));
    if(u0>.1&&u0<.92&&left>.02&&!this.rush)this.keepsTime=clamp(left/Math.max(.02,left+W.d),.62,1.4);
    if(own)f.u=part;const u=f.u,{to}=W;f.lands=to.y;f.aims=false;f.keeps=0;f.kept=false;f.count=-1e9;f.shift=0;(f.goes??=new Spring()).set(to.y);if(u<.8)this.miss=C.d;
    {const p=f.spot??={x:0,y:0,z:0};p.x=to.x;p.y=to.y;p.z=to.z}
    const T=this.toLocal(v.set(to.x-s.vx*left-f.cx,to.y,to.z-s.vz*left-f.cz),w);f.reach=T.z;f.out=T.x;f.fall=(to.y-this.level)/k-Math.min(clamp(this.grade??0,-.7,.7),-.4*this.descent)*this.speed*left/k;f.near=u;return true;
  }
  /** His stride has gone on without a foot on such a way: it goes on to its place, a little quicker. True while it is in the air. */
  _late(f,dt,yaw,ground){
    const W=f.way;W.u=Math.min(1,W.u+dt/clamp(W.T*.6,.10,.30));if(f.yaw1!==undefined&&f.passed)yaw=f.yaw1+clamp(wrap(yaw-f.yaw1),-.06,.06);this._drawn(f,yaw,ground);this._round(f,dt);f.u=W.u;
    if(W.u<1)return true;this._letgo(f);f.clear.set();f.count=-1e9;f.aims=false;f.keeps=0;f.shift=0;this._down(f,ground);f.edge=true;return false;
  }
  /** A step while he stands or comes to a stand, that goes over an edge: by a plan too. True if it does. */
  _reach(f,dt,ground){
    const to=f.mark??f.goal,k=this.scale;let W=f.way;
    if(f.t===0||f.g===undefined||!f.sent&&W?.on||f.sent&&Math.hypot(to.x-W.to.x,to.z-W.to.z)>.015){
      const g=this._ground(f,ground,to.x,to.z,f.goalYaw),d=Math.hypot(to.x-f.P.x,to.z-f.P.z);f.g=f.lands=g; // the other foot counts its treads from here
      if(f.sent||W?.on||Math.abs(g-f.P.y)>.05||this._edged(ground,f.P.x,f.P.z,to.x,to.z)){
        const C=f.cand??={x:0,y:0,z:0,d:0},by=g-(f.P.y+f.h*k),u=f.sent?W.u:0;C.x=to.x;C.y=g;C.z=to.z;
        if(!f.sent)f.took=clamp(Math.max(f.took,W?.on?(1-W.u)*W.T*.9:0,.20+.25*d+.35*Math.abs(by)),.16,.46);f.free=f.flies;
        // On its way up to the next tread he calls it back: then it stops where it is, and does not first run on into the riser.
        if(!f.sent&&f.pace){const {x,z}=f.pace,n=Math.hypot(x,z),on=.19*k+.12*n*f.took;if(n>.2&&(C.x-f.P.x)*x+(C.z-f.P.z)*z<0&&ground(f.P.x+x/n*on,f.P.z+z/n*on)>f.P.y+f.h*k+.02){f.pace.x*=.15;f.pace.z*=.15}}
        W=this._send(f,C,u,f.took,{yaw:f.goalYaw,ground,aim:by>.05?-.12:-.28,lands:by<-.08?-.26:0});f.sent=true;
      }
    }
    if(!f.sent)return false;
    f.t+=dt/f.took;W.u=clamp(f.t);this._drawn(f,f.goalYaw,ground);f.u=W.u;
    if(W.u>=1){this._letgo(f);f.a=W.a;this._down(f,ground)}return true;
  }
  /** The foot in the air goes round the one he stands on, not through it, and does not come down on it. */
  _round(f,dt){
    const g=this.feet[f.sign>0?1:0],k=this.scale;
    if(g.mode==='lock'){
      // Both soles in his own sight: the middle, and which way they point.
      const {x,z,wide}=this._apartOf(f.P,f.yaw,g),near=z<0?Math.max(smooth(f.u,.02,.25),1-smooth(-z,.34,.58)):1-smooth(z,.34,.58);
      f.clear.to(clamp((wide+.06)*near-f.sign*x,0,.36)*near*(f.way?.on?smooth(f.u,0,.2):1),38+42*this.cut,dt);
    }
    let c=k*f.sign*f.clear.x*(f.way?.on?1-smooth(f.way.u,.5,.9):1);
    // Round the other foot, but not into a riser.
    if(f.way?.on&&this.ground&&Math.abs(c)>.02){const o=this._bite??={x:0,z:0},x=Math.cos(this.yaw),z=-Math.sin(this.yaw),y=f.P.y+f.h*k;for(let i=0;i<6&&this._bites(this.ground,f.P.x+c*x,f.P.z+c*z,f.yaw,y,o,-.005);i++)c*=i<5?.7:0}
    f.P.x+=c*Math.cos(this.yaw);f.P.z-=c*Math.sin(this.yaw); // a planned place is clear of it already
  }
  /** The feet of a recorded move. A foot that carries stays where it came down. */
  _steps(dt,s,mv){
    const {ground}=s,k=this.scale,A=[0,0,0,0,0],n=this._next??={};
    this.feet.forEach((f,i)=>{
      f.p0=2;f.far=f.need=f.tipGoal=f.tip0=0;f.free=true;mv.foot(i,A);
      // Out of the air a foot begins where it is drawn, not where it left the ground.
      if(f.mode==='air'){this.toWorld(f.A.x,f.A.z,f.P);f.yaw=this.yaw+f.sign*TOE*.6;f.P.y=this._ground(f,ground);f.a=0;f.h=Math.max(0,this.y/k+f.A.y-FOOT.ankle-f.P.y/k)}
      const N=this.toWorld(A[0],A[1],w),yawN=this.yaw+A[4];
      if(mv.down(i)){
        // He stands on a foot that is far from the recorded one, as whoever lets the sprint go while he pushes off: it comes after in one short quick step, its heel up
        // as it was. It used to be there in the next picture, half a metre on, and drew his hips 20 cm down with it.
        if((f.mode==='lock'||f.mode==='air'||f.anew&&f.mode==='swing')&&Math.hypot(f.P.x-N.x,f.P.z-N.z)>.45*k){f.off.set(f.P.x-N.x,0,f.P.z-N.z);f.offYaw=wrap(f.yaw-yawN);f.g0=f.P.y;f.h0=f.h;f.a0=f.a-A[3];f.t=f.u0=0;f.anew=false;this._letgo(f);f.mode='swing';f.late=1}
        if(f.late&&f.mode==='swing'&&f.t<LATE-1e-6){
          f.t+=dt;f.u=0;const e=smooth(f.t/LATE),g=this._ground(f,ground,N.x,N.z,yawN);f.P.x=N.x+f.off.x*(1-e);f.P.z=N.z+f.off.z*(1-e);f.yaw=yawN+f.offYaw*(1-e);f.a=A[3]+f.a0*(1-e);
          f.h=f.h0*(1-e)+.05*Math.sin(Math.PI*clamp(f.t/LATE));f.P.y=Math.max(mix(f.g0,g,e),Math.min(ground(f.P.x,f.P.z),Math.max(f.g0,g)+.02)-f.h*k);return;
        }
        // Out of his own stride: the foot comes down where it is, not where the recorded one was.
        const own=(f.mode==='air'||f.anew&&f.mode==='swing')&&Math.hypot(f.P.x-N.x,f.P.z-N.z)<.45*k;
        f.anew=false;if(f.mode!=='lock'){if(!own){f.yaw=yawN;f.P.x=N.x;f.P.z=N.z}this._along(f,this._tread(ground,f.P.x,f.P.z,f.yaw));f.shift=0;this._down(f,ground)}
        f.a+=(A[3]-f.a)*ease(30,dt);f.h=0;f.t=0;f.late=0;
        return;
      }
      mv.next(i,n);const old=f.mode==='swing';if(!old||f.anew){if(old&&f.pace){f.P.x+=f.pace.x*dt;f.P.z+=f.pace.z*dt}f.off.set(f.P.x-N.x,0,f.P.z-N.z);f.offYaw=wrap(f.yaw-yawN);f.g0=f.P.y;f.h0=f.h-A[2];f.a0=f.a-A[3];f.t=0;f.u0=Math.min(n.u,.9);f.mode='swing';f.anew=false;
        f.late=n.u>.6&&Math.hypot(f.off.x,f.off.z)>.2*k?1:0} // the recorded foot is nearly down: his comes after in the quick step
      if(f.late===1){f.late=2;f.g0=f.P.y}
      // What was left over from the old way of going is gone when the foot comes down, or in a fifth of a second.
      f.t+=dt;const u=f.u=n.u,fade=1-(f.late?smooth(f.t/LATE):smooth(Math.max(f.t/.24,(u-f.u0)/Math.max(.1,1-f.u0)),0,.85));
      f.P.x=N.x+f.off.x*fade;f.P.z=N.z+f.off.z*fade;f.yaw=yawN+f.offYaw*fade;f.a=A[3]+(f.a0??0)*fade;
      this.toWorld(n.x/k+n.fx,n.z/k+n.fz,v);const g1=this._ground(f,ground,v.x,v.z,f.yaw),base=mix(f.g0,g1,g1>f.g0?smooth(u,0,.62):smooth(u,.30,1)),here=ground(f.P.x,f.P.z);
      f.h=Math.max(.042*Math.sin(Math.PI*u),A[2]+(f.h0??0)*fade,f.late?.05*Math.sin(Math.PI*clamp(f.t/LATE)):0);f.P.y=Math.max(base,Math.min(here,base+.35)+(.012-f.h*k)*(here>base+.02?1:0));
    });
  }
  /** How far before his hips the foot comes down. Down a flight that is nearly under the body, not far out in front of it. */
  contact(step,duty){const G=this.gaits,far=G.contact*2*step*duty/G.sweep;return mix(this.flight?.rise>0?mix(far,Math.min(far,.17),this.stairs):far,UNDER,this.descent??0)}
  /** The ground has let go of him: from the stride his legs go over into those of the leap in a fifth of a second, not from one picture to the next. */
  _takesOff(f,dt){
    const {pose}=this,s=f.side,foot=s+'_Foot',o=f.flown??={t:0,D:new Vector3(),Q:new Quaternion(),new:true};if(o.t>=TAKES||!f.hung)return;
    const H=pose.P(s+'_Thigh'),A=v.copy(pose.P(foot));if(o.new){o.new=false;o.D.copy(f.hung).sub(A).add(H);o.Q.copy(f.aloft).multiply(q.copy(pose.Q(foot)).invert())}
    const k=1-smooth(o.t,0,TAKES);o.t+=dt;const Q=new Quaternion().slerp(o.Q,k).multiply(pose.Q(foot)),pole=new Vector3().copy(pose.P(s+'_Calf')).sub(H);
    pole.z+=.25;pose.limb(s+'_Thigh',s+'_Calf',foot,A.clone().addScaledVector(o.D,k),pole);pose.setQ(foot,Q);
  }
  /**
   * However quickly he is sent to and fro, his head turns no faster in the world than a head does, and his chest a little slower, whatever the hips do under them
   * and whatever way he stood before. What is held back comes after in the next pictures.
   */
  _eases(dt,free){
    const {pose}=this,L=this.faced??={chest:0,head:0,t:-9},on=!free&&dt>0&&this.time-L.t<.1&&this.time>=L.t;
    const looks=n=>{const b=pose.list[pose.at[n]];v.set(0,0,1).applyQuaternion(q.copy(b.Q).multiply(q2.copy(b.Q0).invert()));return this.yaw+Math.atan2(v.x,v.z)};
    for(const [k,n,S,most] of [['chest','Spine2',this.chestTurn,CHESTS],['head','Head',this.headTurn,HEADS]]){
      const now=looks(n),by=wrap(now-L[k])+(k==='head'?(this.lookTurn?.v??0)*dt:0),over=on?by-clamp(by,-most*dt,most*dt):0;
      if(Math.abs(over)>1e-4){if(k==='chest')for(const s of ['Spine','Spine1','Spine2'])pose.bend(s,Y,-over/3);else{pose.bend('Neck',Y,-over*.42);pose.bend('Head',Y,-over*.58)}S.x-=over}
      L[k]=now-over;
    }
    L.t=this.time;
  }
  /** In the air a foot is drawn up over what it would strike in the next seventh of a second: the edge he has run off, a low post. Not over the ground
   *  he comes down on. After hero-drop.js and hero-leap.js have drawn him. f.over_: how far. */
  aloft(dt){for(const f of this.feet)if(f.mode==='air'&&this.airTime>0&&!this.strides)this._clears(f,dt);else f.over_?.set()} // a leap out of the stride sees to that itself
  _clears(f,dt){
    const {pose,ground}=this,k=this.scale,s=f.side,foot=s+'_Foot',H=pose.P(s+'_Thigh'),A=v.copy(pose.P(foot)),T=u3.copy(pose.P(s+'_Toe0')),L=f.over_??=new Spring();let by=0;
    if(ground)for(let i=0;i<6;i++){
      const t=i*.03,fall=((this.rose??0)*t-4.9*t*t)/k,x0=(this.vx??0)*t,z0=(this.vz??0)*t,floor=(ground(this.x+x0,this.z+z0)-this.y)/k;if(i&&fall<=floor)break; // he is down before he gets there
      for(const q of [-.45,.35,1,1.5]){const x=A.x+(T.x-A.x)*q,z=A.z+(T.z-A.z)*q,y=mix(A.y-.085,T.y-.02,clamp(q))+.5*(q>1?Math.min(0,T.y-A.y+.07):0)+fall,o=this.toWorld(x,z,this._clearsAt??={x:0,z:0}),g=(ground(o.x+x0,o.z+z0)-this.y)/k;if(g<H.y-.30&&g>y-.015&&g>floor+.08)by=Math.max(by,g+.015-y)}
    }
    if(by<=0&&L.x<.002){L.set();return}
    const up=L.to(Math.min(by,.40),by>L.x?34:12,dt),Q=new Quaternion().copy(pose.Q(foot)),pole=new Vector3().copy(pose.P(s+'_Calf')).sub(H);pole.z+=.25;const to=A.clone();to.y+=up;
    const d=to.distanceTo(H);if(d<FOLD)to.sub(H).multiplyScalar(FOLD/d).add(H);pose.limb(s+'_Thigh',s+'_Calf',foot,to,pole);pose.setQ(foot,Q);
  }
  _legs(dt,vault=null){
    const {pose}=this,at=[0,0],k=this.scale;
    let need=0,soon=0,strain=0;
    for(const f of this.feet){
      // A step that begins in the air, where he stops in the middle of a stride, lays the sole to the slope as it comes down: laid there at once, its toes tipped into the stone it was still over.
      const lays=f.mode==='lock'?1:f.mode==='step'?Math.max(f.lies??1,smooth(f.u??0,.3,.95)):0;
      f.slope+=((f.slopeGoal??0)*(.5+.5*lays)-f.slope)*ease(18,dt);
      if(f.mode==='air'){ // the drawn pose, seen as a foot, so that a landing starts from it
        if(!vault)this._takesOff(f,dt);f.A.copy(pose.P(f.side+'_Foot'));f.h=0;continue;
      }
      this.toLocal(f.P,v);f.L??=new Vector3();f.psi=wrap(f.yaw-this.yaw);
      // Over the tips of the toes: they stay, the ball of the foot comes up behind them.
      const tip=f.tip=f.mode==='step'?0:Math.max(0,(f.tipGoal??0)+(f.tip0??0));if(tip>.001){const on=FOOT.tip*(1-Math.cos(tip));v.x+=Math.sin(f.psi)*on;v.z+=Math.cos(f.psi)*on;v.y+=FOOT.tip*Math.sin(tip)}f.sunk=f.mode==='swing'&&f.under<0?Math.max(f.under,-f.h-FOOT.tip*Math.sin(tip)):0;v.y+=f.sunk;
      f.L.copy(v);
      // The hips come down until the leading leg reaches the ground.
      f.lies=f.mode==='swing'?mix(f.lies??.4,.4,ease(16,dt)):lays; // leaving a slope the sole lets go of it by and by, or its ball would sink into the stone at once
      ankleAt(f.a,at,f.tilt=f.slope*f.lies);const H=pose.P(f.side+'_Thigh');
      const ax=v.x+Math.sin(f.psi)*at[0],az=v.z+Math.cos(f.psi)*at[0],ay=v.y+f.h+at[1],flat=Math.hypot(ax-H.x,az-H.z);if(f.mode==='lock')strain=Math.max(strain,smooth(flat,.34,.52));
      let top=ay+Math.sqrt(Math.max(.04,REACH*REACH-flat*flat));
      if((az<H.z-.02||this.cut>.2&&f.a<=0)&&(f.mode==='lock'||f.mode==='step'))for(const a of LIFTS){ // behind him the heel lifts first, as far as it goes
        ankleAt(Math.min(f.a,a),at,f.tilt);const x=v.x+Math.sin(f.psi)*at[0],z=v.z+Math.cos(f.psi)*at[0];
        top=Math.max(top,v.y+f.h+at[1]+Math.sqrt(Math.max(.04,REACH*REACH-(x-H.x)**2-(z-H.z)**2)));
      }
      // What the leg has left before it is straight, heel and all. Out of it, a runner has pushed off.
      f.spare=1;if(f.mode==='lock'){ankleAt(-1.2,at,f.tilt);f.spare=REACH-Math.hypot(v.x+Math.sin(f.psi)*at[0]-H.x,v.y+at[1]-H.y,v.z+Math.cos(f.psi)*at[0]-H.z)}
      f.need=H.y-top;need=Math.max(need,(f.goes_&&f.mode==='lock'&&this.moving?Math.min(f.need,.05):f.need)-(f.mode==='swing'||this.about&&f.mode==='step'?.5*(1-(this.rush&&f.mode==='swing'?smooth(f.u??0,.70,1):smooth(f.u??0,.28,.80))):.08*(this.runs?.x??0)*smooth(-v.z,.22,.42)));
      if(f.mode==='swing'&&!this.mv&&f.reach!==undefined){ // the hips begin to sink before the foot is down, not when it is
        ankleAt(this.landPitch,at,0);const x=f.L.x-H.x,z=Math.max(0,f.reach+at[0]-H.z),y=(this.level-this.y)/k+f.fall+at[1];
        soon=Math.max(soon,Math.min(.05+clamp(-f.fall-.03,0,.15),-.004+H.y+this.dip-y-Math.sqrt(Math.max(.04,REACH*REACH-z*z-x*x)))*smooth(f.near,.25,1)*(this.rush?0:1-this.descent));
      }
      if(this.about&&f.mode==='step'&&f.far_){ // in a turn on the spot too: the leg comes down bent, and the hips are there when it does
        const y=(this.level-this.y)/k+FOOT.ankle,r=Math.min(f.far_,.5);soon=Math.max(soon,Math.min(.16,H.y-y-Math.sqrt((REACH*mix(.985,.95,smooth(this.about.u0,1.2,4)))**2-r*r))*smooth(f.u,.1,.95));
      }
      if(f.mode==='step'&&!this.moving&&f.goal&&f.g<this.level){ // down to another tread as he comes to rest: the hips go down with that foot
        const p=this.toLocal(f.mark??f.goal,w),r=Math.min(.45,Math.hypot(p.x-H.x,p.z-H.z));soon=Math.max(soon,Math.min(.24,H.y-(f.g-this.y)/k-FOOT.ankle-Math.sqrt((REACH*.985)**2-r*r))*smooth(f.t,.12,.92));
      }
      if(f.mode==='swing'&&!this.mv&&this.descent>0){ // sink on the standing leg, in good time
        ankleAt(-.45,at,0);const z=f.reach+at[0]-H.z,y=(this.level-this.y)/k+f.fall+at[1];
        // Running down, the line of his hips goes to that place by itself (_line): as high above it as he is above that line now, and a little for how far before him it lies.
        if(this.rush){const r=clamp(z,0,.25);soon=Math.max(soon,(H.y-(this.level-this.y)/k+r*Math.abs(this.steps_??0)-at[1]-Math.sqrt(REACH*REACH-r*r)+.005)*smooth(f.near,.2,.9))}
        else soon=Math.max(soon,(H.y-y-Math.sqrt(Math.max(.04,REACH*REACH-z*z))+.02)*smooth(f.near,0,.8)*this.descent);
      }
    }
    this.strain=strain*this.cut;
    // Down at once, up again without a jerk: a spring that never swings over.
    // On stairs the knees stay a little bent, so that the hips do not bob from tread to tread.
    this.treads=(this.treads??0)+((Math.abs(this.level-this.y)>.012?1:0)-(this.treads??0))*ease(4,dt);
    const want=this.leaps?0:clamp(Math.max(need,soon,.06*this.treads*(1-this.stairs)*(this.go??0)),0,.34),W=want>this.drop?mix(this.moving?need>this.drop?50:28:24,mix(26,42,smooth(this.pace??0,1.8,4)),this.descent??0):mix(15,8,this.treads),x=this.drop-want,c=(this.dropSpeed??0)+W*x,e=Math.exp(-W*dt);
    const from=this.drop,fast=this.dropSpeed??0;this.drop=Math.max(0,want+(x+c*dt)*e);this.dropSpeed=this.drop>0?fast*e-W*c*dt*e:0;
    // However late he sees it, he lets himself down: he is not pulled. A leg that is too short for a moment comes off its heel.
    {const most=fast+(need>from+.05&&!this.rush?34:Math.max(8,30-(this.sinks??0)))*dt;if(this.dropSpeed>most&&(this.treads>.2||this.moving&&!this.mv&&!this.about)){this.dropSpeed=most;this.drop=Math.min(this.drop,from+most*dt)}}
    if(this.drop>1e-4)pose.move('Pelvis',v.copy(pose.P('Pelvis')).add(w.set(0,-this.drop,0)));
    for(const f of this.feet){
      if(f.mode==='air')continue;
      const H=pose.P(f.side+'_Thigh'),sp=Math.sin(f.psi),cp=Math.cos(f.psi);
      const place=a=>{ankleAt(a,at,f.tilt);return f.A.set(f.L.x+sp*at[0],f.L.y+f.h+at[1],f.L.z+cp*at[0])};
      let a=f.a;place(a);
      // A leg at its full length lifts the heel and pushes from the ball.
      if(f.A.distanceTo(H)>REACH&&(f.L.z<H.z+.05||this.cut>.2&&f.mode==='lock'&&f.a<=0)){
        // Turned about the ball the ankle comes nearest to the hip where both lie in one line with it. No further than that.
        const up=H.y-f.L.y-f.h-FOOT.ball*Math.sin(f.tilt),on=(H.x-f.L.x)*sp+(H.z-f.L.z)*cp-FOOT.ball*Math.cos(f.tilt);
        let hi=Math.min(a,0),lo=clamp(wrap(Math.atan2(up,on)-Math.atan2(FOOT.ankle,-FOOT.ball)-f.tilt),-1.2,hi);
        if(place(lo).distanceTo(H)<REACH)for(let i=0;i<9;i++){const m=(lo+hi)/2;place(m).distanceTo(H)<REACH?lo=m:hi=m}
        a=lo;
        place(a);
      }
      // The recorded first steps of a run are slower than he is by then, and the foot that leaves the ground is left behind: the leg flew out after it straight and level. In
      // his running stride a foot in the air is never more than .54 behind his hips; here neither, so the knee bends and the heel comes up.
      if(f.mode!=='swing')f.hauls=false;else if(this.mv?.act==='start'&&this.mv.move.kind==='run')f.hauls=true;
      (f.gone??=new Vector3()).copy(f.A);f.short=Math.max(0,f.A.distanceTo(H)-REACH);f.high=pose.P('Pelvis').y-f.A.y;
      if(f.hauls){const back=H.z-f.A.z;if(back>.44)f.A.z=H.z-.54+.10*Math.exp((.44-back)/.10)}
      // Lifted for a high step a stride too early, it passed so close under his hip that no leg folds so far, and the knee was thrown over: it goes round below him.
      if(f.mode==='swing'&&!f.way?.on&&!this.mv)f.A.y=Math.min(f.A.y,H.y-.10-.22*(1-smooth(Math.hypot(f.A.x-H.x,f.A.z-H.z),.05,.50))*(1-smooth(f.u??0,.80,.95)));
      const d=f.A.distanceTo(H);
      if(d>REACH){ // on a flight a foot that is left behind comes straight up, not through the riser
        const x=f.A.x-H.x,z=f.A.z-H.z,r=x*x+z*z;if(f.way?.on&&!this.rush&&r<(REACH*.97)**2)f.A.y=H.y-Math.sqrt(REACH*REACH-r);else f.A.lerp(H,(d-REACH)/d)}
      f.gone.sub(f.A);f.pitch=a;
      // Knees point where the foot points, a little outwards.
      const knee=pose.P(f.side+'_Calf'),pole=f.pole??=new Vector3();
      pole.set(sp*.8+f.sign*.12,0,cp);
      v.copy(knee).sub(H).addScaledVector(w.copy(pose.P(f.side+'_Foot')).sub(H).normalize(),-v.dot(w));
      (f.knee0??=new Vector3()).copy(v.normalize());pole.normalize();
      this._leg(f,f.A,pole,dt);
    }
    this._apart(dt);
    for(const f of this.feet)if(f.mode==='air'){const H=pose.P(f.side+'_Thigh'),d=w1.copy(pose.P(f.side+'_Foot')).sub(H).normalize();(f.knee??=new Vector3()).crossVectors(d,w2.copy(pose.P(f.side+'_Calf')).sub(H)).normalize()}else(f.knee??=new Vector3()).copy(f.bends);
    for(const f of this.feet)if(f.mode!=='air'){const a=pose.P(f.side+'_Calf'),b=pose.P(f.side+'_Foot');f.steep=Math.atan2(a.z-b.z,a.y-b.y)}
    for(const f of this.feet){
      if(f.mode==='air')continue;
      const a=f.pitch;
      const pitch=a+f.tilt;
      q.setFromAxisAngle(Y,f.psi-f.sign*this.splay).multiply(q2.setFromAxisAngle(X,0));
      // Pitch about the foot's own side axis, which the splay has turned.
      v.set(Math.cos(f.sign*this.splay),0,-Math.sin(f.sign*this.splay));q.multiply(q2.setFromAxisAngle(v,-pitch)).multiply(this.restFoot[f.side]);
      pose.setQ(f.side+'_Foot',q);
      // The toes stay flat while the heel lifts, then relax.
      const air=f.mode==='swing'||f.flew,bend=air?.17+.12*smooth(a,-.1,.3)+.3*smooth(-a,.6,1.4):Math.max(a<0?clamp(-a-f.tip,0,1.1):0,.14*smooth(a,.05,.3));
      // The toes leave the ground last: they stay bent until the ball is high enough for them.
      const last=air&&a<-.2?clamp(-a-f.tip-Math.asin(clamp((f.h+f.sunk)/FOOT.tip,0,1)),0,1.1):0;
      // At push-off a planted toe cannot lag behind the rising heel.
      // Keep the easing as the sole releases or the toes relax.
      const planted=f.mode==='lock'&&a<0?bend:0;
      f.toe=Math.max(last,planted,(f.toe??0)+(bend-(f.toe??0))*ease(air?16:60,dt));
      pose.turn(f.side+'_Toe0',q.setFromAxisAngle(v.set(Math.cos(f.psi),0,-Math.sin(f.psi)),-f.toe));
    }
  }
  /**
   * Hip, knee and foot. The knee bends one way only and no further than it can, and the plane it bends in goes with hip and foot and turns no faster than a
   * thigh can: if the foot asks for more, the foot gives way. pole: where the knee points when the leg hangs down.
   */
  _leg(f,A,pole,dt){
    const {pose}=this,H=pose.P(f.side+'_Thigh'),d=w1.copy(A).sub(H);let n=d.length();if(n<1e-4){d.set(0,-1,0);n=1}d.divideScalar(n);
    if(n<FOLD)A.copy(H).addScaledVector(d,FOLD);
    // The axis of the knee lies across the pole; seen from there the knee is before the line from hip to foot, wherever that line points.
    const side=w2.set(pole.z,0,-pole.x);side.crossVectors(d,side).normalize().addScaledVector(f.knee0,.25);side.addScaledVector(d,-side.dot(d)).normalize();
    const axis=(f.bends??=new Vector3()).crossVectors(d,side);
    if(f.knee&&dt>0){const old=w3.copy(f.knee).addScaledVector(d,-f.knee.dot(d));if(old.lengthSq()>.04){old.normalize();const by=Math.atan2(T0.crossVectors(old,axis).dot(d),clamp(old.dot(axis),-1,1)),most=KNEE*Math.max(1,dt*60);
      if(Math.abs(by)>most){axis.copy(old).applyAxisAngle(d,Math.sign(by)*most);side.crossVectors(axis,d)}}}
    if(this.squash>.10){const w=smooth(this.squash,.10,.24);pose.raise(f.side,A,side,w,w)} // deep in his knees
    pose.limb(f.side+'_Thigh',f.side+'_Calf',f.side+'_Foot',A,side);
  }
  /**
   * No leg goes through the other: where the two shins come near each other the one in the air keeps to its own side, a hand's breadth away,
   * knee and foot. It feels it before they meet, and comes down where it was led (see _down).
   */
  _apart(dt){
    const {pose}=this;let F=null,G=null;for(const f of this.feet){if(f.mode==='air'){f.led=0;return}if((f.mode==='swing'||f.mode==='step')&&(!F||(f.u??f.t)<(F.u??F.t)))F=f}
    this.close=false;
    if(!F){ // both stand: too near, and the one behind has to go
      const [A,B]=this.feet,a=pose.P('L_Calf'),b=pose.P('L_Foot'),c=pose.P('R_Calf'),d=pose.P('R_Foot');A.led=B.led=0;
      if(this.moving)for(let j=0;j<5&&!this.close;j++){const t=j/4,x=mix(a.x,b.x,t),y=mix(a.y,b.y,t),z=mix(a.z,b.z,t),dx=d.x-c.x,dy=d.y-c.y,dz=d.z-c.z,s=clamp(((x-c.x)*dx+(y-c.y)*dy+(z-c.z)*dz)/(dx*dx+dy*dy+dz*dz));if(Math.hypot(x-c.x-dx*s,y-c.y-dy*s,z-c.z-dz*s)<.115)this.close=true}
      return;
    }
    // Not into a riser beside him, however near the other leg is.
    const room=(f,led,least)=>{
      const g=this.ground;if(!g||led<.02)return led;const s=Math.sin(this.yaw)*this.scale*f.sign,c=Math.cos(this.yaw)*this.scale*f.sign,y=this.y+(f.L.y+f.h)*this.scale,o=this._bite??={x:0,z:0};
      const x=this.x+(f.L.x*Math.cos(this.yaw)+f.L.z*Math.sin(this.yaw))*this.scale,z=this.z+(f.L.z*Math.cos(this.yaw)-f.L.x*Math.sin(this.yaw))*this.scale;
      while(led>least&&this._bites(g,x+led*c,z-led*s,f.yaw,y,o,.008))led-=.02;return Math.max(led,least);
    };
    const aside=(f,led)=>{
      const A=v.copy(f.A);A.x+=f.sign*led;const H=pose.P(f.side+'_Thigh'),far=A.distanceTo(H);if(far>REACH)A.lerp(H,(far-REACH)/far);
      u3.copy(f.pole);u3.x+=f.sign*led*3.2;this._leg(f,A,u3,dt);
    };
    // It goes aside, and back again, no faster than a leg can.
    G=this.feet[F.sign>0?1:0];const was=F.led??0;G.led=G.mode==='lock'?0:Math.max(0,(G.led??0)-1.8*dt);if(G.led>1e-4)aside(G,G.led=room(G,G.led,0));
    // A planned foot comes down in its place, and nowhere beside it.
    const wide=F.way?.on?.30*(1-smooth(F.way.u,.66,.97)):.30;let led=Math.min(wide,Math.max(0,was-1.8*dt)),most=was+5*dt,quick=1;if(F.way?.on)quick=mix(.15,1,smooth(F.u,0,.14));if(led>1e-4)aside(F,led=room(F,led,0));
    let rest=0;for(let i=0;i<4;i++){
      const a=pose.P(F.side+'_Calf'),b=pose.P(F.side+'_Foot'),c=pose.P(G.side+'_Calf'),d=pose.P(G.side+'_Foot');
      let push=0,at=1;
      for(let j=0;j<5;j++){ // places down his shin, against the nearest of the other one
        const t=j/4,x=mix(a.x,b.x,t),y=mix(a.y,b.y,t),z=mix(a.z,b.z,t),dx=d.x-c.x,dy=d.y-c.y,dz=d.z-c.z,s=clamp(((x-c.x)*dx+(y-c.y)*dy+(z-c.z)*dz)/(dx*dx+dy*dy+dz*dz)),ex=(x-c.x-dx*s)*F.sign,ez=Math.hypot(y-c.y-dy*s,z-c.z-dz*s);
        const want=mix(.112,-.16,smooth(ez,.05,.34)),p=want-ex;if(p>push){push=p;at=t}
      }
      rest=push;if(push<1e-4||led>=Math.min(wide,most)&&i)break;if(i===0)most=was+mix(5,8.5,smooth(push,.05,.12))*quick*dt; // the toes first have to be off the stone
      led=room(F,Math.min(wide,most,led+push/Math.max(.45,at)),0);aside(F,led);
    }
    F.led=led;
    // Both in the air: the other one makes room as well, but not into a riser, nor beside its place when it is about to come down there.
    if(rest>.02&&G.mode!=='lock'&&G.mode!=='air'){const most=G.way?.on?.22*(1-smooth(G.way.u,.66,.97)):.22,to=Math.min(most,G.led+Math.min(rest,6.8*dt));if(to>G.led)G.led=room(G,to,G.led);aside(G,G.led)}
  }
  /** Over a wall: weight on the left hand, hips low, both legs past on the right. Onto it: feet drawn up on top, then he stands up. */
  _across(j){
    const {pose}=this,up=j.over?0:smooth(j.u,.55,.98),on=smooth(j.u,.08,.30)*(j.over?1-smooth(j.u,.58,.84):1);if(on<.01)return;
    const T=this.toLocal(j.edge,v).y,P=w.copy(pose.P('Pelvis'));
    P.y=mix(P.y,Math.min(P.y,T+(j.over?.35:mix(.38,.84,up))),on);if(j.over)P.x-=.10*on;pose.move('Pelvis',P);
    for(const n of ['Spine','Spine1','Spine2'])pose.bend(n,X,(j.over?.09:.25*(1-up))*on);pose.bend('Neck',X,-.2*on);
    if(j.over){pose.bend('Pelvis',Z,-.36*on);pose.bend('Head',Z,.26*on)}
    for(const [side,sign] of [['L',1],['R',-1]]){
      const H=pose.P(side+'_Thigh'),goal=u3.copy(pose.P(side+'_Foot'));
      if(j.over)v.set(P.x-(sign>0?.50:.66),T+(sign>0?.17:.27),H.z+(sign>0?.02:.20));else v.set(sign*.12,T+mix(.13,FOOT.ankle+.005,up),H.z+mix(.10,.03,up)+sign*.05);
      goal.lerp(v,on);pose.limb(side+'_Thigh',side+'_Calf',side+'_Foot',goal.clone(),v.set(j.over?-.3:sign*.25,.45,1).clone());
      if(!j.over)pose.setQ(side+'_Foot',q.copy(pose.Q(side+'_Foot')).slerp(this.restFoot[side],on*.85));
    }
  }
  /** A hand that bears him stays where it was put, on top of the wall. */
  /**
   * The mantle lies over his left forearm: that arm does not swing. Elbow square, the hand before the hip bone, moving no more than the body does.
   * For a run he gathers it: the hand closes on the folds and draws them up before the hip.
   */
  _mantle(dt,run){
    const w=this.carries.to(this.carry!=='none'&&this.air<.3?1:0,9,dt),up=this.gathers.to(this.carry==='none'?0:run,8,dt);if(w<.01)return;
    const {pose,left}=this,l=pose.list,H=pose.P('Pelvis'),S=pose.P('L_UpperArm'),old=this._kept??=left.map(()=>new Quaternion());left.forEach((i,k)=>old[k].copy(l[i].q));
    // Seen from the chest, half turned with it, and the hand a little late.
    const turn=facing(pose,'Spine1')*.6,sn=Math.sin(turn),cs=Math.cos(turn),late=.012*Math.sin(TAU*((this.shown??0)*2-.12))*this.go;
    // Running he gathers the cloth to his breastbone.
    const x=mix(.155,.045,up),z=mix(.225,.185,up)+.02*Math.sin(TAU*(this.shown??0))*this.go*(1-.6*up),y=mix(S.y-.285,S.y-.17,up)+late;
    pose.reach('L',v.set(H.x+x*cs+z*sn,y,H.z+z*cs-x*sn).clone(),{elbow:w1.set(.22,-.85,-.6),fingers:w2.set(-.30,mix(.02,-.25,up),1),thumb:w3.set(mix(-.25,-.1,up),1,.05)});
    if(w<.995){left.forEach((i,k)=>l[i].q.slerp(old[k],1-w));pose.refresh(left[0])}
    pose.grip('L',mix(.42,.85,up)*w);
  }
  /** Out of breath and standing: hips back, trunk down, head hanging. Any key brings him up at once. */
  _stoop(dt,s,busy){
    const free=!busy&&!this.moving&&this.crouch<.1&&!this.gesture&&!(this.talking>.05)&&!s.held&&this.load<.05&&!this.plan?.spots;this.stood_=free?(this.stood_??0)+dt:0;
    const w=this.stoops.to(free&&this.stood_>.25?smooth(this.effort,.24,.55):0,free?3.4:9,dt);if(w<.002)return;
    const {pose}=this,b=(1.12+.10*(this.gasp??0))*w;pose.move('Pelvis',v.copy(pose.P('Pelvis')).add(w1.set(0,-.055*w-.01*(this.gasp??0)*w,-.155*w)));
    pose.bend('Pelvis',X,.30*b);for(const [n,a] of [['Spine',.10],['Spine1',.14],['Spine2',.12],['Neck',.02],['Head',-.12]])pose.bend(n,X,a*b);
  }
  _lean(dt){
    const w=smooth(this.stoops.x,.08,.95);if(w<.01)return;const {pose}=this,l=pose.list;
    for(const [S,sign,set] of [['L',1,this.left],['R',-1,this.right]]){
      if(S==='L'&&this.carry!=='none')continue;
      const old=this._bent??=set.map(()=>new Quaternion());set.forEach((i,k)=>old[k].copy(l[i].q));
      // Above the knee, on the front of the thigh, fingers inward.
      const a=pose.P(S+'_Thigh'),c=pose.P(S+'_Calf'),d=w1.copy(c).sub(a).normalize(),f=w2.set(0,0,1).addScaledVector(d,-d.z).normalize();
      pose.reach(S,v.copy(a).lerp(c,.72).addScaledVector(f,.075).clone(),{elbow:u3.set(sign*.75,.05,-.5).clone(),fingers:d.clone().addScaledVector(X,-sign*.45).normalize(),thumb:w3.set(-sign,.1,-.15).clone()});
      if(w<.995){set.forEach((i,k)=>l[i].q.slerp(old[k],1-w));pose.refresh(set[0])}
      pose.grip(S,.22);
    }
  }
  _bear(dt,mv){
    const {pose}=this;
    for(const [i,side,sign] of [[0,'L',1],[1,'R',-1]]){
      const h=this.palms[i],on=!!mv?.bears(i);
      if(on&&!h.on){this.toWorld(...(p=>[p.x,p.z])(pose.hold(side)),h.P);h.top=mv.top;h.P.y=mv.top+.016}
      h.on=on;h.w+=((on?1:0)-h.w)*ease(on?26:12,dt);if(h.w<.02)continue;
      const goal=pose.hold(side).clone().lerp(this.toLocal(h.P,v),h.w);
      // Let the recorded forearm take over on release as the palm
      // leaves the wall. Fading position alone leaves a twisted wrist.
      pose.reach(side,goal,{turn:smooth(h.w,.05,.91),elbow:new Vector3(sign*.8,.1,-.6),fingers:new Vector3(-sign*.25,-.13,1),thumb:new Vector3(-sign,.1,0)});
      ledgeGrip(this,side,h.top,h.w,!on);
    }
  }
  _hands(j){
    // On the edge while the weight comes over it. Over a wall the right arm keeps the balance.
    const on=smooth(j.u,.06,.22)*(1-smooth(j.u,.55,.78));if(on<.01)return;
    for(const [side,sign] of j.over?[['L',1]]:[['L',1],['R',-1]]){
      this.toLocal(j.edge,v);v.x+=sign*.21;v.y-=.008;v.z+=.03;
      w.copy(this.pose.hold(side));w.lerp(v,on);u3.copy(w);
      this.pose.reach(side,u3,{turn:j.u>.55?smooth(on,0,.82):1,elbow:v.set(sign*.8,.1,-.6).clone(),fingers:v.set(-sign*.25,-.25,1).clone(),thumb:w.set(-sign,.1,0).clone()});
      ledgeGrip(this,side,j.edge.y,on,j.u>.55);
    }
  }
  _gaze(dt,s){
    let yaw=0,pitch=0;
    if(s.look&&!s.vault){
      const g=wrap(s.look[0]-this.yaw),wide=Math.abs(g),m=clamp(this.go??0),turns=1-smooth(Math.abs(this.toTurn??0),.12,.7)*m;
      // Looking over the shoulder is hard work. Beyond that he looks ahead. On his way he minds the way, most of all where he turns.
      yaw=clamp(g,-mix(1.05,.55,m),mix(1.05,.55,m))*(1-smooth(wide,mix(1.7,.8,m),mix(2.5,1.6,m)))*turns;pitch=clamp(-s.look[1],-.45,.55)*(1-smooth(wide,1.5,2.3));
      const calm=1-.55*running(this.speed/this.scale);yaw*=calm;pitch*=Math.min(calm,1-.5*m); // under way the view may look up and down, his head goes half as far
    }
    // Every now and then, on an easy way, something beside it takes his eye: a look of a second, the eyes first (this.glance), then the head, the chest a little.
    const G=this.peeks??={in:3,left:0,yaw:0,n:0},pace=this.speed/this.scale,easy=this.moving&&!s.vault&&!this.mv&&!this.about&&!this.flight&&!this.coming&&this.crouch<.1&&this.stairs<.05&&pace>.8&&pace<5&&Math.abs(this.toTurn??0)<.2&&Math.abs(yaw)<.25;
    if(!easy){G.left=0;G.in=Math.max(G.in,1.5)}
    else if(G.left>0)G.left-=dt;
    else if((G.in-=dt)<=0){const r=n=>{const x=Math.sin((++G.n)*n+this.time)*43758.5453;return x-Math.floor(x)};G.left=.85+.5*r(12.9898);G.in=4+4*r(78.233);G.yaw=(r(37.719)<.5?-1:1)*mix(.19,.44,r(93.989))*(1-.35*smooth(pace,2.8,4.6));G.at=G.left}
    this.glance=G.left>0?G.yaw:0;if(G.left>0&&G.at-G.left>.10)yaw=clamp(yaw+G.yaw,-.6,.6);
    this.look[0]=this.lookTurn.to(yaw,9,dt);this.look[1]=this.lookNod.to(pitch,9,dt);
    const [y,p]=this.look,{pose}=this;if(Math.abs(y)+Math.abs(p)<1e-3)return;
    pose.bend('Spine2',Y,y*.16);pose.bend('Neck',Y,y*.32);
    const side=v.set(Math.cos(y*.5),0,-Math.sin(y*.5)).clone();
    pose.bend('Neck',side,p*.35);pose.bend('Head',Y,y*.46);pose.bend('Head',side,p*.5);
  }
  /** height: metres fallen. */
  land(height){this.bounce=130;this.squashSpeed+=clamp(1.3+1.9*Math.sqrt(Math.max(0,height)),1.2,6.2)}
}

// A recording of someone standing, read a few times a second and eased.
function still(pose,clip){
  const fps=10,n=Math.floor(clip.duration*fps),set=sampler(pose,clip),b=pose.n*4,rows=new Float32Array(n*b),pelvis=new Float32Array(n*3);
  for(let i=0;i<n;i++){pose.rest();set(i/fps);pose.list.forEach((x,k)=>x.q.toArray(rows,i*b+4*k));const p=pose.P('Pelvis');pelvis.set([p.x*.6,p.y,0],3*i)}
  const read=(time,out)=>{
    // Forwards, then backwards, so that it never jumps.
    const span=2*(n-1);let t=(time*fps)%span;if(t>n-1)t=span-t;
    const i=Math.min(n-2,Math.floor(t)),f=t-i,o=i*b;
    for(let k=0;k<out.length;k++){const c=o+4*k,d=c+b,s=rows[c]*rows[d]+rows[c+1]*rows[d+1]+rows[c+2]*rows[d+2]+rows[c+3]*rows[d+3]<0?-f:f,g=1-f;
      out[k].set(g*rows[c]+s*rows[d],g*rows[c+1]+s*rows[d+1],g*rows[c+2]+s*rows[d+2],g*rows[c+3]+s*rows[d+3]).normalize()}
    for(let k=0;k<3;k++)read.pelvis[k]=mix(pelvis[3*i+k],pelvis[3*i+3+k],f);
  };
  read.pelvis=[0,.89,0];return read;
}
const key=(pose,draw)=>{pose.rest();draw(pose);return pose.list.map(b=>b.q.clone())};
const leg=(p,side,sign,hip,knee,foot,out=.05)=>{
  const d=a=>v.set(sign*out,-Math.cos(a),Math.sin(a)).clone();
  p.swing(side+'_Thigh',p.P(side+'_Calf').clone().sub(p.P(side+'_Thigh')),d(hip));p.swing(side+'_Calf',p.P(side+'_Foot').clone().sub(p.P(side+'_Calf')),d(hip-knee));
  p.bend(side+'_Foot',X,-(hip-knee)-foot+hip-knee);
};
const arm=(p,side,sign,swing,out,bent)=>{
  const up=v.set(sign*Math.sin(out),-Math.cos(out)*Math.cos(swing),Math.cos(out)*Math.sin(swing)).clone();
  p.swing(side+'_UpperArm',p.P(side+'_Forearm').clone().sub(p.P(side+'_UpperArm')),up);
  p.swing(side+'_Forearm',p.P(side+'_Hand').clone().sub(p.P(side+'_Forearm')),v.set(sign*(Math.sin(out)*.5-.15),-Math.cos(swing+bent),Math.sin(swing+bent)).clone());
};
function rise(p){for(const n of ['Spine1','Spine2'])p.bend(n,X,.04);leg(p,'L',1,.95,1.25,-.25);leg(p,'R',-1,-.18,.45,-.6);arm(p,'L',1,-.35,.55,.7);arm(p,'R',-1,.75,.45,.9)}
function fall(p){for(const n of ['Spine1','Spine2'])p.bend(n,X,.09);leg(p,'L',1,.42,.62,-.2,.12);leg(p,'R',-1,.12,.52,-.3,.12);arm(p,'L',1,.15,.95,.6);arm(p,'R',-1,.25,.9,.6);p.bend('Head',X,.15)}
function tuck(p){p.bend('Pelvis',X,.35);for(const n of ['Spine','Spine1','Spine2'])p.bend(n,X,.12);p.bend('Neck',X,-.25);p.bend('Head',X,-.2);leg(p,'L',1,1.45,1.75,-.1,.16);leg(p,'R',-1,1.0,1.65,-.4,.2);arm(p,'L',1,.7,.3,.4);arm(p,'R',-1,.7,.3,.4)}
