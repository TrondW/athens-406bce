// Lykos on his feet. Takes the capsule's movement and gives a whole body:
// which foot is down and stays down, when the next one lifts, how high the
// ground is under each, how the trunk leans, and where he looks. A foot on the
// ground is held in the city's own coordinates until it leaves it, so it
// cannot slide. Metres of the 1.8 m body inside, metres of the city outside.
import {Quaternion,Vector3} from 'three';
import {axes} from './hero-pose.js';
import {Carriage,PARTS} from './hero-moves.js';
import {ride} from './horse-rider.js';
import {Spring,ankleAt,FOOT,stepAt,dutyAt,running,sprinting,runs,fromClip,fromCurves,middles,sampler,clamp,smooth,mix,wrap,foldOf} from './hero-gait.js';

const {X,Y,Z}=axes,TAU=Math.PI*2,ease=(k,dt)=>1-Math.exp(-k*dt);
const v=new Vector3(),w=new Vector3(),u3=new Vector3(),q=new Quaternion(),q2=new Quaternion();
const ROPE=.0075;                  // half as thick as a rein or halter in the hand
const REST=.105,TOE=.13;           // half the width between the feet, and how far the toes turn out
const REACH=.7935;                 // longest leg from hip to ankle
const LIFTS=[-.35,-.7,-1.1];         // how far a heel may be off the ground
const TWIST=.86;                   // how far the hips turn over a standing foot before he spins on the ball of it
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
  /** W: how quickly it goes, a second. */
  start(W=13){this.on=this.known?1:0;this.W=W}
  /** Put somewhere else: there is no old pose to go on from. */
  forget(){this.on=0;this.known=false}
  /** a: the joints, hip: the place of the hips; changed here. */
  apply(dt,a,hip){
    const {x,v,old,speed,W}=this,n=a.length,h=Math.max(dt,1e-3);
    if(this.on===1){
      for(let i=0;i<n;i++){const s=speed[i],l=s.length()*h;q.copy(old[i]);if(l>1e-6)q.premultiply(q2.setFromAxisAngle(w.copy(s).normalize(),l));turnOf(q.multiply(q2.copy(a[i]).invert()),x[i]);this.new[i].copy(a[i])}
      this.hip.copy(this.hipOld).addScaledVector(this.hipSpeed,h).sub(hip);this.hipNew.copy(hip);
    }else if(this.on){
      if(this.on===2){
        for(let i=0;i<n;i++)v[i].copy(speed[i]).addScaledVector(turnOf(q.copy(a[i]).multiply(q2.copy(this.new[i]).invert()),u3),-1/h);
        this.hipV.copy(this.hipSpeed).sub(u3.copy(hip).sub(this.hipNew).divideScalar(h));
      }
      const e=Math.exp(-W*dt),go=(x,v)=>{u3.copy(v).addScaledVector(x,W);x.addScaledVector(u3,dt).multiplyScalar(e);v.addScaledVector(u3,-W*dt).multiplyScalar(e)};
      for(let i=0;i<n;i++)go(x[i],v[i]);go(this.hip,this.hipV);
    }
    if(this.on){
      let most=this.hip.lengthSq();for(let i=0;i<n;i++){const l=x[i].length();most=Math.max(most,l*l);if(l>1e-5)a[i].premultiply(q.setFromAxisAngle(w.copy(x[i]).divideScalar(l),l))}
      hip.add(this.hip);this.on=most<1e-6&&this.on>2?0:Math.min(3,this.on+1);
    }
    for(let i=0;i<n;i++){turnOf(q.copy(a[i]).multiply(q2.copy(old[i]).invert()),speed[i]).divideScalar(h);old[i].copy(a[i])}
    this.hipSpeed.copy(hip).sub(this.hipOld).divideScalar(h);this.hipOld.copy(hip);if(!this.known){this.known=true;for(const s of speed)s.set(0,0,0);this.hipSpeed.set(0,0,0)}
  }
}
const turnOf=(q,out)=>{const s=q.w<0?-1:1,n=Math.hypot(q.x,q.y,q.z);if(n<1e-7)return out.set(0,0,0);return out.set(q.x,q.y,q.z).multiplyScalar(s*2*Math.atan2(n,s*q.w)/n)};

/** Arms and part of the twist come from the recorded run (hero-moves.js); the legs stay ours. */
const CALM=1;
// The push on him along x and z; how far his head and his chest have turned before the hips; where he stands beside the capsule.
const BACK=.13; // m the hips go back for each radian he bows
const SPRINGS=['pushX','pushZ','castX','castZ','headTurn','chestTurn','wayX','wayZ','restX','restZ','weight','lookTurn','lookNod','runs','burden'];
/** Down a flight: how much nearer to the body the feet come down, in body heights of one metre. */
const UNDER=.11;
export class HeroMotion{
  constructor(pose,clips,{scale=1,onStep=null}={}){
    this.pose=pose;this.scale=scale;this.onStep=onStep;
    this.walk=fromClip(pose,clips.walk,{left:.735,speed:1.012,duty:.60});
    this.run=fromCurves(pose,runs.run);this.sprint=fromCurves(pose,runs.sprint);
    this.idle=still(pose,clips.idle);this.talk=clips.talk&&still(pose,clips.talk);this.listen=clips.listen&&still(pose,clips.listen);
    this.mean=middles(this.walk);this.midst=[this.walk,this.run,this.sprint].map(g=>{let s=0;for(let i=1;i<g.pelvis.length;i+=3)s+=g.pelvis[i];return 3*s/g.pelvis.length});
    this.keys={rise:key(pose,rise),fall:key(pose,fall),tuck:key(pose,tuck)};
    this.a=pose.list.map(()=>new Quaternion());this.b=pose.list.map(()=>new Quaternion());
    pose.rest();
    this.restFoot={L:pose.Q('L_Foot').clone(),R:pose.Q('R_Foot').clone()};
    this.restToe={L:pose.list[pose.at.L_Toe0].q0.clone(),R:pose.list[pose.at.R_Toe0].q0.clone()};
    this.splay=Math.atan2(.034,.134);
    this.phase=.61;this.time=0;this.yaw=0;this.lean=0;this.roll=0;this.crouch=0;this.air=0;this.cut=0;this.spin=0;this.level=null;this.drop=0;this.squash=0;this.squashSpeed=0;
    this.soft=new Soft(pose.n);this.palms=[0,1].map(()=>({P:new Vector3(),w:0,on:false}));this.move=null;this._move=null;this.hip=new Vector3();this.parts=PARTS.map(n=>pose.at[n]);this.arms=PARTS.filter(n=>/Arm|Forearm|Hand|Clavicle/.test(n)).map(n=>pose.at[n]);this.bearing=['R_Clavicle','R_UpperArm','R_Forearm'].map(n=>pose.at[n]).filter(i=>i!==undefined);
    for(const k of SPRINGS)this[k]=new Spring();this.side=0;this.rest=new Vector3();
    this.speed=0;this.moving=false;this.look=[0,0];this.gesture=null;this.effort=0;this.talking=0;
    this.feet=[['L',1,0],['R',-1,.5]].map(([side,sign,offset])=>({side,sign,offset,mode:'lock',P:new Vector3(),yaw:0,a:0,h:0,off:new Vector3(),offYaw:0,g0:0,t:0,from:new Vector3(),fromYaw:0,A:new Vector3(),slope:0,p0:2,need:0,far:0,age:0,last:new Vector3(),slip:new Vector3(),turn:new Spring(),clear:new Spring()}));
  }
  /** Put him down at once, both feet square. */
  place(x,y,z,yaw,ground=null){
    this.x=x;this.y=y;this.z=z;this.yaw=yaw;this.level=y;this.speed=this.vx=this.vz=0;this.moving=false;this.move=this._move=null;this.soft.forget();this.lean=this.roll=this.drop=this.dropSpeed=this.squash=this.squashSpeed=this.air=this.cut=this.spin=this.fast=this.toTurn=this.leap=0;for(const k of SPRINGS)this[k].set();this.side=0;this.rest.set(0,0,0);
    for(const f of this.feet){this._stand(f);f.P.set(f.goal.x,0,f.goal.z);f.P.y=ground?ground(f.P.x,f.P.z):y;f.yaw=f.goalYaw;f.mode='lock';f.a=f.h=f.need=f.far=0;f.p0=2;f.turn.set();f.clear.set()}
  }
  /** Recorded moves have arrived, see hero-moves.js. */
  learn(moves){this.carriage=new Carriage(moves,this.pose)}
  toWorld(lx,lz,out){const s=Math.sin(this.yaw),c=Math.cos(this.yaw),k=this.scale;out.x=this.x+k*(lx*c+lz*s);out.z=this.z+k*(lz*c-lx*s);return out}
  toLocal(p,out){const dx=p.x-this.x,dz=p.z-this.z,s=Math.sin(this.yaw),c=Math.cos(this.yaw),k=1/this.scale;return out.set(k*(dx*c-dz*s),k*(p.y-this.y),k*(dx*s+dz*c))}
  _stand(f,bare=false){
    f.goal??=new Vector3();
    const wide=mix(REST,.15,this.crouch);
    this.toWorld(f.sign*wide,f.sign*(.02+.10*this.crouch),f.goal);if(!bare){f.goal.x+=this.rest.x;f.goal.z+=this.rest.z}
    // While he turns on the spot a foot is set down for where the hips will be.
    f.goalYaw=this.yaw+f.sign*TOE+clamp(this.toTurn??0,-.62,.62);
  }
  // Rise of the ground from heel to ball. A step edge does not count as a slope.
  _ground(f,ground,x=f.P.x,z=f.P.z,yaw=f.yaw){
    const s=Math.sin(yaw)*this.scale,c=Math.cos(yaw)*this.scale,ball=ground(x+s*.12,z+c*.12),heel=ground(x-s*.05,z-c*.05),d=ball-heel;
    if(Math.abs(d)<.085*this.scale){f.slopeGoal=Math.atan2(d,.17*this.scale);return heel+d*.29}
    f.slopeGoal=0;return Math.max(ball,heel);
  }
  /** How far along the foot has to move, in metres, to stand on one tread and not in the riser before or behind it. */
  _tread(ground,x,z,yaw){
    const k=this.scale,s=Math.sin(yaw),c=Math.cos(yaw),h=d=>ground(x+s*d*k,z+c*d*k),edge=.06*k;
    const cost=t=>{const heel=h(t-.075),mid=h(t+.03),ball=h(t+.11),tip=h(t+.155),toe=h(t+.20);if(heel-mid>edge||mid-ball>edge||tip-ball>edge||toe-tip>edge)return 9;return Math.abs(t)+(ball-mid>edge||mid-heel>edge?.05:0)+(tip-toe>edge?.02:0)+(ball-tip>edge?.06:0)};
    let best=0,least=cost(0);if(least===0)return 0;
    for(let t=.02;t<=.2;t+=.02)for(const v of [t,-t]){const e=cost(v);if(e<least-1e-6){least=e;best=v}}
    return best*k;
  }
  /** 0 to 1: how much of a flight goes down before him. He sees it a step before he is on it. */
  _descent(dt,s,speed){
    let see=0;
    if(speed>.4&&s.grounded){
      const far=mix(.6,1,smooth(speed,1,3)),y=d=>s.y-s.ground(s.x+s.vx/speed*d*far,s.z+s.vz/speed*d*far),half=y(.5),all=y(1);
      if(all<1.1*far&&half>-.03)see=smooth(all/far,.12,.36);
    }
    // A spring that never swings over, so that the hips begin to sink without a jerk.
    const W=13,want=see*(1-this.crouch),x=(this.descent??0)-want,c=(this.sinking??0)+W*x,e=Math.exp(-W*dt);
    this.sinking=((this.sinking??0)-W*c*dt)*e;return this.descent=clamp(want+(x+c*dt)*e);
  }
  /** Moves the print of a foot along its own heading. */
  _along(f,d){f.P.x+=Math.sin(f.yaw)*d;f.P.z+=Math.cos(f.yaw)*d}
  update(dt,s){
    const {pose}=this,k=this.scale,{ground}=s;
    this.x=s.x;this.y=s.y;this.z=s.z;this.time+=dt;
    const speed=Math.hypot(s.vx,s.vz),body=speed/k,mv=this.move,vault=mv?null:s.vault; // a recorded vault is a move like the others
    this.speed=speed;this.crouch+=(Number(s.crouch??0)-this.crouch)*ease(9,dt);
    const airborne=!s.grounded;this.airTime=airborne?(this.airTime??0)+dt:0;
    this.air+=((airborne&&this.airTime>.05||vault?1:0)-this.air)*ease(airborne?16:20,dt);

    // ---- heading ----
    // Where he wants to go, not where he is still carried. The hips turn no faster than steps can follow, begin and end softly.
    const held=airborne||vault||mv,wR0=running(this.pace??body),want=s.face??(held?null:s.aim)??(speed>.18?Math.atan2(s.vx,s.vz):null);
    let gap=want===null?0:wrap(want-this.yaw);
    // Nearly right about there are two ways round. He keeps to one: the way he turns already, or away from the foot that lands next.
    if(Math.abs(gap)>2){this.side||=Math.abs(this.spin)>1?Math.sign(this.spin):Math.abs(gap)>2.7?-this.nextFoot:Math.sign(gap);if(gap*this.side<0)gap+=this.side*TAU}else this.side=0;
    let now=gap;
    if(speed>1.2*k&&s.aim!=null&&!held){ // at speed he cannot face far from the way he is carried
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
    this.lean=bowed(Math.atan(fore/9.8)*(fore>0?mix(.42,.5,wR0):mix(.24,.36,wR0)),fore>0?.32:.20);
    this.roll=bowed(Math.atan(aside/9.8)*mix(.38,.54,wR0),.32);
    // How much of a turn or a brake it is, 0 to 1.
    this.fast=Math.max(body,(this.fast??0)-3.2*dt);
    const brake=speed>.2?-(this.pushX.x*s.vx+this.pushZ.x*s.vz)/speed:0,cutGoal=held||s.aim==null||!this.moving?0:Math.max(smooth(Math.abs(gap),.55,1.7),smooth(brake,2.5,6))*smooth(this.fast,.4,1.3);
    this.cut+=(cutGoal-this.cut)*ease(cutGoal>this.cut?16:7,dt);const C=this.cut;

    // ---- which part of the stride ----
    const go=mv?!mv.done:s.aim!=null&&!airborne?this.moving||speed>.10:this.moving?speed>.10:speed>.22;
    if(mv)this.moving=true;
    if(go&&!this.moving&&!airborne)this._setOff(s);
    if(!go&&this.moving)this._halt();
    // While he turns about he is still a man in haste, however slow he is for a moment.
    this.pace=(this.pace??body)+(Math.max(body,.62*this.fast*C)-(this.pace??body))*ease(mix(18,14,C),dt);
    const pace=this.pace,wR=running(pace)*(1-this.crouch),wS=sprinting(pace);
    let step=stepAt(body,this.crouch,this.grade=(this.grade??0)+((s.grade??0)-(this.grade??0))*ease(8,dt)),beat=body/(2*step);
    const fall=this._descent(dt,s,speed),duty=mix(mix(dutyAt(pace),Math.max(dutyAt(pace),.50),fall),.64,this.crouch);
    // Turning takes steps of its own: quicker and shorter ones.
    const quick=this.moving&&!mv?Math.max(1.75*C,.26*Math.abs(this.spin)*(1-wR))*(1+1.0*(this.strain??0)):0;
    this.haste=(this.haste??0)+(Math.max(0,quick-beat)-(this.haste??0))*ease(18,dt);
    const own=beat;if(this.haste>.01){beat+=this.haste;step=Math.max(.10,body/(2*beat))}
    this.stride=step*k;
    // Whoever faces his way and does not get on is held by something: his stride waits, and the foot in the air goes down beside the other.
    this.pinned=speed<.12&&Math.abs(gap)<.6&&this.moving&&!mv?(this.pinned??0)+dt:0;
    this.waits=(this.waits??0)+((this.pinned>.08?1:0)-(this.waits??0))*ease(this.pinned>.08?9:13,dt);
    if(mv)this.phase=mv.phase();
    else if(this.moving&&!airborne)this.phase=(this.phase+beat*dt)%1;
    // Slowing down, feet stay longer on the ground. A foot that has just left it must not fall back.
    let leap=0;
    if(!mv&&this.moving&&!airborne&&duty>this.duty){
      let u=1;for(const f of this.feet){const p=(this.phase+f.offset)%1;if(f.mode==='swing'&&f.p0>1&&p>this.duty)u=Math.min(u,(p-this.duty)/(1-this.duty))}
      if(u<1){const by=(duty-this.duty)*(1-u);this.phase=(this.phase+by)%1;this.behind=(this.behind??0)+by;leap=dt>0?by/dt:0}
    }
    // Trunk and arms take such a leap of the feet over a tenth of a second.
    this.behind=(this.behind??0)*(1-ease(11,dt));const beatOf=(this.phase-this.behind+2)%1;
    // A body in quick steps has less time to rise and fall.
    this.leap=(this.leap??0)+(leap-(this.leap??0))*ease(18,dt);this.bob=this.moving?(own/Math.max(1e-3,own+(this.haste>.01?this.haste:0)+this.leap))**2:1;
    this.duty=duty;
    const wMove=this.moving||airborne?smooth(Math.max(body,.95*C),.05,.95):0;this.go=(this.go??0)+(wMove-(this.go??0))*ease(11,dt);

    // ---- the joints ----
    const {a,b}=this,list=pose.list,big=clamp(Math.max(step,.6*this.cut)/this.walk.step,.4,1.45);
    this.idle(this.time,a);
    if(this.talking>.001&&(this.act==='listen'?this.listen:this.talk)){(this.act==='listen'?this.listen:this.talk)(this.time,b);for(let i=0;i<a.length;i++)a[i].slerp(b[i],this.talking)}
    const sway=this.idle.pelvis,px=[0,0,0],py=[0,0,0];
    let side=sway[0],high=sway[1],ahead=0;
    // Trunk and arms go over to the run a little after the legs, and without haste.
    const wT=mv?this.runs.to(wR,40,dt):this.runs.to(wR,13,dt),gW=this.go*(1-wT),gR=this.go*wT;
    if(gW>.001){
      this.walk.joints(beatOf,b);this.walk.pelvisAt(beatOf,px);
      // A longer step swings arms and trunk further about their middle.
      for(let i=0;i<a.length;i++){const m=this.mean[i];q.copy(m).slerp(b[i],mix(1,big,.8));a[i].slerp(q,gW/(1-gR))}
      side=mix(side,px[0],this.go);high=mix(high,mix(this.midst[0],px[1],this.bob),this.go);
    }
    if(gR>.001){
      this.run.joints(beatOf,b);this.run.pelvisAt(beatOf,px);
      for(let i=0;i<a.length;i++)a[i].slerp(b[i],gR);
      if(wS>.001){this.sprint.joints(beatOf,b);this.sprint.pelvisAt(beatOf,py);for(let i=0;i<a.length;i++)a[i].slerp(b[i],gR*wS);for(let i=0;i<3;i++)px[i]=mix(px[i],py[i],wS)}
      this.carriage?.over(a,beatOf,speed,gR*CALM);
      side=mix(side,px[0],gR);high=mix(high,mix(mix(this.midst[1],this.midst[2],wS),px[1],this.bob),gR);
    }
    if(this.air>.001){
      const r=smooth(s.vy??0,-2.2,2.6),A=this.keys.rise,B=this.keys.fall,C=this.keys.tuck;
      for(let i=0;i<a.length;i++){q.copy(B[i]).slerp(A[i],vault?1:r);if(vault){const {u,over}=vault;q.slerp(C[i],smooth(u,.04,.28)).slerp(over?B[i]:C[i],smooth(u,.55,.85))}a[i].slerp(q,this.air)}
    }
    if(mv){
      mv.joints(a,this.parts);[side,high,ahead]=mv.hip;
      // Out of a run his arms sink as soon as the legs have caught him.
      if(mv.act==='stop'){const u=.85*smooth(mv.t/mv.move.time,.22,.8);this.idle(this.time,b);for(const i of this.arms)a[i].slerp(b[i],u)}
    }
    // An arm with something in the hand hangs quieter than the free one.
    {const load=.7*this.burden.to(s.held?1:0,7,dt)*this.go;if(load>.01)for(const i of this.bearing)a[i].slerp(this.mean[i],load)}
    this.hip.set(side,high,ahead);if(mv!==this._move){for(const f of this.feet)f.anew=true;this.soft.start(mv?.act==='start'?mv.move.kind==='run'?5.5:8:12);this._move=mv}
    this.soft.apply(dt,a,this.hip);
    for(let i=1;i<a.length;i++)list[i].q.copy(a[i]);
    // A landing folds the knees and they push back up.
    const B=this.bounce??130;this.squashSpeed+=(-this.squash*B-this.squashSpeed*(B<130?2*Math.sqrt(B):17))*dt;this.squash+=this.squashSpeed*dt;
    if(this.squash<0){this.squash=0;this.squashSpeed=Math.max(0,this.squashSpeed)}
    // He sinks over the foot that brakes or turns him: softly down, softly up again.
    const force=Math.hypot(this.pushX.x,this.pushZ.x),sink=Math.max(0,this.weight.to(mv||airborne?0:.012*smooth(force,1,4)+.075*smooth(force,3,9)*(.4+.6*C),11,dt));
    const down=Math.max(this.descent,smooth(-(this.grade??0),.12,.5))*(1-this.crouch),low=down*.085+this.crouch*.27+Math.min(B<130?.5:.42,this.squash)+sink;
    list[pose.at.Pelvis].p.copy(list[pose.at.Pelvis].p0);
    // The capsule climbs a stair in jerks. The hips take it as a ramp.
    this.level??=s.y;
    this.level=airborne||vault?s.y:clamp(this.level+((s.ramp??s.y)-this.level)*ease(speed>3?16:12,dt),s.y-.30,s.y+.30);
    pose.refresh();
    const hipY=this.hip.y-low+(this.level-s.y)/k;
    pose.move('Pelvis',v.set(this.hip.x,hipY,this.hip.z));

    // He stands where his foot came down, a hand's breadth from the capsule. Setting off he comes back over it.
    {const {rest}=this;this.restX.to(this.moving||airborne?0:rest.x,8,dt);this.restZ.to(this.moving||airborne?0:rest.z,8,dt);const x=this.restX.x/k,z=this.restZ.x/k;
      if(Math.abs(x)+Math.abs(z)>1e-4)pose.move('Pelvis',v.copy(pose.P('Pelvis')).add(w.set(x*cs-z*sn,0,x*sn+z*cs)))}
    // The hips stay over the way, the feet come down beside it (see _feet); the trunk goes only part of the way with them.
    // The faster he walks, the more he bows into it.
    const on=1-this.air,lean=(this.lean+.05*smooth(body,1.1,2.4)*(1-wR)*this.go*(1-this.crouch))*on,roll=-this.roll*on;
    if(Math.abs(lean)+Math.abs(roll)>1e-4){
      pose.turn('Pelvis',q.setFromAxisAngle(X,lean*.4).multiply(q2.setFromAxisAngle(Z,roll*.55)));
      for(const n of ['Spine','Spine1','Spine2']){pose.bend(n,X,lean*.2);pose.bend(n,Z,roll*.15)}
      pose.bend('Neck',X,-lean*.35);pose.bend('Head',X,-lean*.35);pose.bend('Neck',Z,-roll*.3);pose.bend('Head',Z,-roll*.35);
    }
    // Arms come a little away from the body for balance when he is thrown round.
    if(C>.02)for(const [side,x] of [['L',1],['R',-1]]){pose.bend(side+'_UpperArm',Z,x*(.07+.13*wR)*C);pose.bend(side+'_Forearm',X,-.16*C*(1-wR))}
    const bow=this.crouch*.62+(B<130?foldOf(this.squash):Math.min(.5,this.squash*1.6));
    if(bow>1e-3){pose.move('Pelvis',v.copy(pose.P('Pelvis')).add(w.set(0,0,-BACK*bow)));pose.bend('Pelvis',X,bow*.45);for(const n of ['Spine','Spine1','Spine2'])pose.bend(n,X,bow*.25);pose.bend('Neck',X,-bow*.45);pose.bend('Head',X,-bow*.45)}
    {const c=this.chestTurn.x,h=this.headTurn.x-c;if(Math.abs(c)+Math.abs(h)>.002){for(const n of ['Spine','Spine1','Spine2'])pose.bend(n,Y,c/3);pose.bend('Neck',Y,h*.42);pose.bend('Head',Y,h*.58)}}
    // Past someone in a crowd: that shoulder back, the eyes still ahead.
    if(Math.abs(this.shoulder??0)>.01){const t=this.shoulder;pose.bend('Pelvis',Y,.12*t);pose.bend('Spine',Y,.14*t);pose.bend('Spine1',Y,.18*t);pose.bend('Spine2',Y,.18*t);pose.bend('Neck',Y,-.26*t);pose.bend('Head',Y,-.28*t);pose.bend(t>0?'L_UpperArm':'R_UpperArm',X,-.10*Math.abs(t))}
    // Hard breathing lifts the chest.
    if(this.effort>.02){const br=Math.sin(this.time*TAU*(.45+.35*this.effort))*this.effort;pose.bend('Spine2',X,-.035*br);pose.bend('L_Clavicle',Z,.035*br);pose.bend('R_Clavicle',Z,-.035*br);pose.bend('Neck',X,.03*br)}

    if(mv&&!airborne)this._steps(dt,s,mv);else this._feet(dt,s,{vault,wR,wS,step,duty,beat,big});
    if(vault)this._across(vault);
    this._legs(dt);
    if(vault)this._hands(vault);
    this._bear(dt,mv);
    this.gesture?.(pose,dt,this);
    this.jolt?.draw(pose,dt,this); // he ran into something (hero-jolt.js)
    this._gaze(dt,s);
    this.tight=Math.max(gR,this.air*.4);
  }
  /** The fingers, last of all, when everybody who has something for a hand to do has said so. */
  hands(dt){const {pose}=this;pose.slack(this.tight??0);this.tight=0;pose.settle(dt,this.time,this.moving&&!(this.air>.5)?this.phase:-1)}
  /** On a horse, getting on or off: horse-rider.js. */
  ride(dt,horse,look){this.move=this._move=null;this.soft.forget();ride(this,dt,horse,look)}
  /** The rein in his right hand while the horse walks beside him. */
  leadHand(horse){
    const {pose}=this,b=horse.body,p=v.copy(b.bits[0]).add(b.bits[1]).multiplyScalar(.5*b.root.scale.x).applyQuaternion(b.root.quaternion).add(b.root.position);this.toLocal(p,w);
    const s=pose.P('R_UpperArm'),far=w.sub(s);far.y=Math.min(far.y,-.05);const n=far.length();far.multiplyScalar(Math.min(.40,n*.6)/n);const goal=new Vector3(s.x+clamp(far.x,-.32,-.02),s.y-.27,s.z+clamp(far.z,-.12,.34));
    pose.reach('R',goal,{fingers:v.set(-.35,.1,.9).clone(),thumb:w.set(.1,1,0).clone(),elbow:u3.set(-.4,-1,-.4).clone()});pose.clasp('R',ROPE);
  }
  /** He stops over the foot in front: it stays, the other closes up to it, and the hips come between them. */
  _halt(){
    this.moving=false;const k=this.scale;this._stand(this.feet[0],true);this._stand(this.feet[1],true);
    let best=null,far=-9;for(const f of this.feet){if(f.mode==='swing'){this._pick(f);continue}const d=(f.P.x-this.x)*Math.sin(this.yaw)+(f.P.z-this.z)*Math.cos(this.yaw);if(d>far){far=d;best=f}}
    this.rest.set(0,0,0);if(best){this.rest.set(best.P.x-best.goal.x,0,best.P.z-best.goal.z);const l=this.rest.length(),most=.17*k;if(l>most)this.rest.multiplyScalar(most/l)}
  }
  // The foot that is further behind goes first.
  _setOff(s){
    this.moving=true;
    const dx=s.vx,dz=s.vz,n=Math.hypot(dx,dz)||1,back=this.feet.map(f=>((f.P.x-this.x)*dx+(f.P.z-this.z)*dz)/n);
    const [L,R]=back,first=Math.abs(L-R)>.03?(L<R?0:1):wrap(Math.atan2(dx,dz)-this.yaw)>0?0:1;
    if(this.feet[first].mode==='step')this.feet[first].mode='lock';
    this.phase=(dutyAt(this.speed/this.scale)+.012+(first?.5:0))%1;
  }
  /** +1 if the left foot comes down next, else -1. */
  get nextFoot(){const [L]=this.feet,p=(this.phase+L.offset)%1;return p>.5?1:-1}
  /** The hips pass over a standing foot as far as the joints allow. Then he spins on the ball of it, heel off the ground. */
  _spin(f,dt,ground){
    const t=wrap(f.yaw-this.yaw),over=Math.abs(t)>TWIST;f.up=(f.up??0)+((over?1:0)-(f.up??0))*ease(over?22:9,dt);
    if(over){
      const yaw=this.yaw+Math.sign(t)*TWIST,r=FOOT.ball*this.scale;
      f.P.x+=r*(Math.sin(f.yaw)-Math.sin(yaw));f.P.z+=r*(Math.cos(f.yaw)-Math.cos(yaw));f.yaw=yaw;f.P.y=this._ground(f,ground);
    }
    if(f.up>.001)f.a=mix(f.a,Math.min(f.a,-.38),f.up);
  }
  _pick(f){f.p0=2;f.mode='step';f.t=0;f.from.copy(f.P);f.from.y+=f.h*this.scale;f.fromYaw=f.yaw;f.lift=.03;f.took=.26}
  _down(f,ground){
    f.mode='lock';f.h=f.up=0;f.P.y=this._ground(f,ground);
    this.onStep?.(f.side,this.speed,f.P);
  }
  _feet(dt,s,{vault,wR,wS,step,duty,beat,big}){
    const {ground}=s,k=this.scale,A=[0,0,0,0],B=[0,0,0,0],still=!this.moving;
    const airborne=this.air>.5||vault;
    for(const f of this.feet){
      if(airborne){f.mode='air';f.p0=2;continue}
      if(f.mode==='air'){ // touch down where the foot is
        this.toWorld(f.A.x,f.A.z,f.P);f.yaw=this.yaw+f.sign*TOE*.6;f.a=0;this._down(f,ground);
        if(!still){const p=(this.phase+f.offset)%1;if(p>duty){f.mode='lock'}}
        continue;
      }
      if(still){
        this._stand(f);
        const other=this.feet[f.sign>0?1:0];
        if(f.mode==='swing')this._pick(f);
        if(f.mode==='lock'){
          f.a+=(0-f.a)*ease(16,dt);this._spin(f,dt,ground);
          const d=Math.hypot(f.goal.x-f.P.x,f.goal.z-f.P.z),t=Math.abs(wrap(f.goalYaw-f.yaw)),need=d/(.13*k)+t/.55;
          const od=other.mode==='lock'?Math.hypot((other.goal?.x??other.P.x)-other.P.x,(other.goal?.z??other.P.z)-other.P.z)/(.13*k)+Math.abs(wrap((other.goalYaw??other.yaw)-other.yaw))/.55:0;
          if(need>1&&other.mode!=='step'&&need>=od){this._pick(f);f.lift=.045+.05*clamp(d);f.took=clamp(.24+.22*d,.24,.36)}
          continue;
        }
        f.t+=dt/f.took;const u=clamp(f.t),e=smooth(u);
        f.P.x=mix(f.from.x,f.goal.x,e);f.P.z=mix(f.from.z,f.goal.z,e);f.yaw=f.fromYaw+wrap(f.goalYaw-f.fromYaw)*e;
        const g=this._ground(f,ground);f.P.y=mix(f.from.y,g,e);f.h=f.lift*Math.sin(Math.PI*u);f.a+=(-.35*Math.sin(Math.PI*u)-f.a)*ease(20,dt);
        if(u>=1)this._down(f,ground);
        continue;
      }
      // ---- striding ----
      let p=(this.phase+f.offset)%1;const small=clamp(big,.35,1);
      // A foothold that has gone out of reach is let go early. That swing begins at once and lasts longer.
      if(p<f.p0)f.p0=2;
      if(f.p0>1&&f.mode==='lock'&&p<duty&&(f.need>.045&&p>.5*duty||(f.short>.003||wR>.2&&f.spare<this.speed*dt/k*.6)&&p>.3*duty&&f.L.z<0&&!(this.descent>.1)||(f.pitch??0)<-1&&p>.6*duty||f.far>mix(.42,.62,this.cut)*k))f.p0=p;
      if(f.p0<=1)p=duty+(p-f.p0)/(1-f.p0)*(1-duty);
      // Swing and stance are fitted to the present share of each.
      const own=g=>p<duty?p/duty*g.duty:g.duty+(p-duty)/(1-duty)*(1-g.duty);
      this.walk.footAt(own(this.walk),A);
      // A long walking step reaches back more than forward.
      const kw=step*duty/(this.walk.step*this.walk.duty);A[1]=A[1]*kw-.045*clamp(kw-1);A[2]*=mix(.4,1,small);A[3]*=small;
      if(wR>0){
        this.run.footAt(own(this.run),B);if(wS>0){const C=this.sprint.footAt(own(this.sprint),[]);for(let i=0;i<4;i++)B[i]=mix(B[i],C[i],wS)}
        const kr=step*duty/(mix(this.run.step*this.run.duty,this.sprint.step*this.sprint.duty,wS));B[1]*=kr;
        for(let i=0;i<4;i++)A[i]=mix(A[i],B[i],wR);
      }
      // The knee is not thrown straight before the heel comes down: he reaches hardly further than he will step.
      if(p>=duty&&wR<1){const m=this.contact(wR,wS,step,duty)+UNDER*(this.descent??0)+.03,d=.06;if(A[1]>m-d)A[1]=mix(m-d*Math.exp((m-d-A[1])/d),A[1],wR)}
      // Going down stairs the ball of the foot lands first.
      const toe=smooth(-(this.grade??0),.12,.45)*(p<duty?1-smooth(p,.02,.17):smooth((p-duty)/(1-duty),.55,.95));
      A[3]=mix(A[3],-.52,toe);
      A[1]-=UNDER*(this.descent??0);
      if(this.crouch>0){A[0]=mix(A[0],.12,this.crouch);A[2]*=1-.3*this.crouch}
      // The feet go the way he goes, whichever way he faces.
      const tx=this.wayX.x,tz=this.wayZ.x,lx=f.sign*A[0]+A[1]*tx,lz=A[1]*tz;
      const N=this.toWorld(lx,lz,w);
      // Against the push: ahead when he brakes, on the outside of a bend. Only so can he push that way.
      {const g=HIGH/9.8*mix(.42,.50,wR),x=this.castX.x*g,z=this.castZ.x*g,l=Math.hypot(x,z),m=l>1e-4?.24*(1-Math.exp(-l/.24))/l:1;N.x-=x*m*k;N.z-=z*m*k}
      // He does not reach further than the leg can bear him.
      if(p>=duty){const x=(N.x-this.x)/k,z=(N.z-this.z)/k,l=Math.hypot(x,z),m=mix(.42,.40,wR),d=.09;if(l>m-d&&x*s.vx+z*s.vz>0){const by=mix(1,(m-d*Math.exp((m-d-l)/d))/l,smooth((p-duty)/(1-duty),.3,.75));N.x=this.x+x*by*k;N.z=this.z+z*by*k}}
      // Turned for where the hips will be when they are over this foot: more outward than inward.
      const over=((p<duty?0:(1-p))+duty*.5)/Math.max(beat,.5),lead=this.toTurn*(1-Math.exp(-4.6*over)),yawN=this.yaw+f.turn.to(clamp(lead,f.sign>0?-.62:-.88,f.sign>0?.88:.62),20,dt)+f.sign*mix(.10,.05,wR);
      if(p<duty){
        f.anew=false;if(f.mode!=='lock'){const c=k*f.sign*f.clear.x;f.P.x=N.x+c*Math.cos(this.yaw);f.P.z=N.z-c*Math.sin(this.yaw);f.yaw=yawN;f.clear.set();this._along(f,this._tread(ground,f.P.x,f.P.z,f.yaw));f.shift=0;this._down(f,ground)}
        f.a=A[3];f.h=0;this._spin(f,dt,ground);
        f.far=Math.hypot(f.P.x-N.x,f.P.z-N.z);
      }else{
        const u=f.u=(p-duty)/(1-duty),old=f.mode==='swing';
        if(!old||f.anew){f.u0=old?Math.min(u,.9):0;f.h0=old?f.h-A[2]:0;f.off.set(f.P.x-N.x,0,f.P.z-N.z);f.offYaw=wrap(f.yaw-yawN);f.g0=f.P.y+(f.mode==='step'?f.h*k:0);f.a0=f.a-A[3];f.shift=0;f.mode='swing';f.age=0;f.slip.set(0,0,0);f.free=old}
        // A foot leaves the ground at rest, however fast he is turning over it.
        else{if(!f.age&&!f.free)f.slip.set((f.last.x-N.x)/dt,wrap(f.last.y-yawN)/dt,(f.last.z-N.z)/dt);f.age+=dt*(1-(this.waits??0))}
        f.last.set(N.x,yawN,N.z);
        const part=clamp((u-(f.u0??0))/(1-(f.u0??0))),fade=1-smooth(part,0,.72),ease0=f.age*Math.max(0,1-part/.72)**2;f.anew=false;
        f.P.x=N.x+f.off.x*fade+f.slip.x*ease0;f.P.z=N.z+f.off.z*fade+f.slip.z*ease0;f.yaw=yawN+f.offYaw*fade+f.slip.y*ease0;this._round(f,dt);f.a=A[3]+(f.a0??0)*(1-smooth(part,0,f.u0?.8:.3));
        // Look where the foot will land and lift it over what lies between.
        const left=(1-u)*(1-duty)*2*step*k/Math.max(this.speed,.2),z1=this.contact(wR,wS,step,duty)*k;
        const go=this.speed>.05?z1/this.speed:0,X1=this.x+s.vx*(left+go),Z1=this.z+s.vz*(left+go);
        f.shift=(f.shift??0)+(this._tread(ground,X1,Z1,f.yaw)-(f.shift??0))*ease(14,dt);this._along(f,f.shift*smooth(part,.1,.9));
        const g1=this._ground(f,ground,X1+Math.sin(f.yaw)*f.shift,Z1+Math.cos(f.yaw)*f.shift,f.yaw),base=mix(f.g0,g1,g1>f.g0?smooth(part,0,.62):smooth(part,.15,1));
        const over=d=>ground(f.P.x+Math.sin(f.yaw)*d,f.P.z+Math.cos(f.yaw)*d),here=Math.max(over(0),over(.17),over(-.09));
        // Where the hips will have to be when this foot takes the weight.
        const T=this.toLocal(v.set(X1+Math.sin(f.yaw)*f.shift-s.vx*left,g1,Z1+Math.cos(f.yaw)*f.shift-s.vz*left),w);f.reach=T.z;f.out=T.x;f.fall=(g1-this.level)/k-Math.min(clamp(this.grade??0,-.7,.7),-.4*this.descent)*this.speed*left/k;f.near=u;
        f.h=Math.max(0,A[2]+(f.h0??0)*fade);f.P.y=Math.max(base,Math.min(here,base+.35)+(.012-f.h*k)*(here>base+.02?1:0));
        if(this.waits>.001){const e=smooth(this.waits);this._stand(f);f.P.x=mix(f.P.x,f.goal.x,e);f.P.z=mix(f.P.z,f.goal.z,e);f.h*=1-e;f.a*=1-e;f.P.y=mix(f.P.y,ground(f.P.x,f.P.z),e)}
      }
    }
  }
  /** The foot in the air goes round the one he stands on, not through it, and does not come down on it. */
  _round(f,dt){
    const g=this.feet[f.sign>0?1:0],k=this.scale;
    if(g.mode==='lock'){
      // Both soles in his own sight: the middle, and which way they point.
      const a=this.toLocal(f.P,v),b=this.toLocal(g.P,u3),pa=wrap(f.yaw-this.yaw),pb=wrap(g.yaw-this.yaw),x=a.x+.06*Math.sin(pa)-b.x-.06*Math.sin(pb),z=a.z+.06*Math.cos(pa)-b.z-.06*Math.cos(pb);
      // Half as long as the soles reach along his way, and half as wide as they lie across it.
      const wide=.055+.065*(Math.abs(Math.sin(pa))+Math.abs(Math.sin(pb))),near=z<0?Math.max(smooth(f.u,.02,.25),1-smooth(-z,.34,.58)):1-smooth(z,.34,.58);
      f.clear.to(clamp((wide+.045)*near-f.sign*x,0,.24)*near,34,dt);
    }
    const c=k*f.sign*f.clear.x;f.P.x+=c*Math.cos(this.yaw);f.P.z-=c*Math.sin(this.yaw);
  }
  /** The feet of a recorded move. A foot that carries stays where it came down. */
  _steps(dt,s,mv){
    const {ground}=s,k=this.scale,A=[0,0,0,0,0],n=this._next??={};
    this.feet.forEach((f,i)=>{
      f.p0=2;f.far=f.need=0;f.free=true;mv.foot(i,A);const N=this.toWorld(A[0],A[1],w),yawN=this.yaw+A[4];
      if(mv.down(i)){
        f.anew=false;if(f.mode!=='lock'){f.yaw=yawN;f.P.x=N.x;f.P.z=N.z;this._along(f,this._tread(ground,f.P.x,f.P.z,f.yaw));f.shift=0;this._down(f,ground)}
        f.a+=(A[3]-f.a)*ease(30,dt);f.h=0;f.t=0;
        if(Math.hypot(f.P.x-N.x,f.P.z-N.z)>.45*k){f.off.set(f.P.x-N.x,0,f.P.z-N.z);f.g0=f.P.y;f.offYaw=f.h0=f.a0=0;f.mode='swing';f.late=true}
        return;
      }
      const old=f.mode==='swing';if(!old||f.anew){f.off.set(f.P.x-N.x,0,f.P.z-N.z);f.offYaw=wrap(f.yaw-yawN);f.g0=f.P.y;f.h0=f.h-A[2];f.a0=f.a-A[3];f.t=0;f.mode='swing';f.late=false;f.anew=false}
      // What was left over from the old way of going is gone when the foot comes down, or in a fifth of a second.
      f.t+=dt;mv.next(i,n);const u=f.u=n.u,fade=1-smooth(Math.max(f.t/.24,u),0,.85);
      f.P.x=N.x+f.off.x*fade;f.P.z=N.z+f.off.z*fade;f.yaw=yawN+f.offYaw*fade;f.a=A[3]+(f.a0??0)*fade;
      this.toWorld(n.x/k+n.fx,n.z/k+n.fz,v);const g1=this._ground(f,ground,v.x,v.z,f.yaw),base=mix(f.g0,g1,g1>f.g0?smooth(u,0,.62):smooth(u,.30,1)),here=ground(f.P.x,f.P.z);
      f.h=Math.max(.032*Math.sin(Math.PI*u),A[2]+(f.h0??0)*fade);f.P.y=Math.max(base,Math.min(here,base+.35)+(.012-f.h*k)*(here>base+.02?1:0));
    });
  }
  contact(wR,wS,step,duty){
    // Down a flight the foot comes down nearly under the body, not far out in front of it.
    const w=this.walk.contact*step*duty/(this.walk.step*this.walk.duty),r=mix(this.run.contact,this.sprint.contact,wS);return mix(w,r,wR)-UNDER*(this.descent??0);
  }
  _legs(dt){
    const {pose}=this,at=[0,0],k=this.scale;
    let need=0,soon=0,strain=0;
    for(const f of this.feet){
      f.slope+=((f.mode==='lock'||f.mode==='step'?f.slopeGoal??0:(f.slopeGoal??0)*.5)-f.slope)*ease(18,dt);
      if(f.mode==='air'){ // the drawn pose, seen as a foot, so that a landing starts from it
        f.A.copy(pose.P(f.side+'_Foot'));f.h=0;continue;
      }
      this.toLocal(f.P,v);f.L??=new Vector3();f.L.copy(v);
      f.psi=wrap(f.yaw-this.yaw);
      // The hips come down until the leading leg reaches the ground.
      ankleAt(f.a,at,f.tilt=f.slope*(f.mode==='swing'?.4:1));const H=pose.P(f.side+'_Thigh');
      const ax=v.x+Math.sin(f.psi)*at[0],az=v.z+Math.cos(f.psi)*at[0],ay=v.y+f.h+at[1],flat=Math.hypot(ax-H.x,az-H.z);if(f.mode==='lock')strain=Math.max(strain,smooth(flat,.34,.52));
      let top=ay+Math.sqrt(Math.max(.04,REACH*REACH-flat*flat));
      if((az<H.z-.02||this.cut>.2&&f.a<=0)&&f.mode==='lock')for(const a of LIFTS){ // behind him the heel lifts first, as far as it goes
        ankleAt(Math.min(f.a,a),at,f.tilt);const x=v.x+Math.sin(f.psi)*at[0],z=v.z+Math.cos(f.psi)*at[0];
        top=Math.max(top,v.y+f.h+at[1]+Math.sqrt(Math.max(.04,REACH*REACH-(x-H.x)**2-(z-H.z)**2)));
      }
      // What the leg has left before it is straight, heel and all. Out of it, a runner has pushed off.
      f.spare=1;if(f.mode==='lock'){ankleAt(-1.2,at,f.tilt);f.spare=REACH-Math.hypot(v.x+Math.sin(f.psi)*at[0]-H.x,v.y+at[1]-H.y,v.z+Math.cos(f.psi)*at[0]-H.z)}
      f.need=H.y-top;need=Math.max(need,f.need-(f.mode==='swing'?.5*(1-smooth(f.u??0,.28,.80)):.08*(this.runs?.x??0)*smooth(-v.z,.22,.42)));
      if(f.mode==='swing'&&!this.move&&f.reach!==undefined){ // the hips begin to sink before the foot is down, not when it is
        ankleAt(.18,at,0);const x=f.L.x-H.x,z=Math.max(0,f.reach+at[0]-H.z),y=(this.level-this.y)/k+f.fall+at[1];
        soon=Math.max(soon,Math.min(.05+clamp(-f.fall-.03,0,.15),-.012+H.y-y-Math.sqrt(Math.max(.04,REACH*REACH-z*z-x*x)))*smooth(f.near,.25,1)*(1-this.descent));
      }
      if(f.mode==='swing'&&!this.move&&this.descent>0){ // sink on the standing leg, in good time
        ankleAt(-.45,at,0);const z=f.reach+at[0]-H.z,y=(this.level-this.y)/k+f.fall+at[1];
        soon=Math.max(soon,(H.y-y-Math.sqrt(Math.max(.04,REACH*REACH-z*z))+.02)*smooth(f.near,0,.8)*this.descent);
      }
    }
    this.strain=strain*this.cut;
    // Down at once, up again without a jerk: a spring that never swings over.
    // On stairs the knees stay a little bent, so that the hips do not bob from tread to tread.
    this.treads=(this.treads??0)+((Math.abs(this.level-this.y)>.012?1:0)-(this.treads??0))*ease(4,dt);
    const want=clamp(Math.max(need,soon,.06*this.treads),0,.34),W=want>this.drop?mix(this.moving?50:24,mix(26,42,smooth(this.pace??0,1.8,4)),this.descent??0):mix(15,8,this.treads),x=this.drop-want,c=(this.dropSpeed??0)+W*x,e=Math.exp(-W*dt);
    this.drop=Math.max(0,want+(x+c*dt)*e);this.dropSpeed=this.drop>0?(this.dropSpeed??0)*e-W*c*dt*e:0;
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
      const d=f.A.distanceTo(H);f.short=Math.max(0,d-REACH);
      if(f.short>0)f.A.lerp(H,f.short/d);
      f.pitch=a;
      // Knees point where the foot points, a little outwards.
      const knee=pose.P(f.side+'_Calf');
      u3.set(sp*.8+f.sign*.12,0,cp);u3.y=0;
      v.copy(knee).sub(H).addScaledVector(w.copy(pose.P(f.side+'_Foot')).sub(H).normalize(),-v.dot(w));
      u3.normalize().addScaledVector(v.normalize(),.25);
      pose.limb(f.side+'_Thigh',f.side+'_Calf',f.side+'_Foot',f.A,u3);
      const pitch=a+f.tilt;
      q.setFromAxisAngle(Y,f.psi-f.sign*this.splay).multiply(q2.setFromAxisAngle(X,0));
      // Pitch about the foot's own side axis, which the splay has turned.
      v.set(Math.cos(f.sign*this.splay),0,-Math.sin(f.sign*this.splay));q.multiply(q2.setFromAxisAngle(v,-pitch)).multiply(this.restFoot[f.side]);
      pose.setQ(f.side+'_Foot',q);
      // The toes stay flat while the heel lifts, then relax.
      const bend=a<0?clamp(-a,0,.95)*(f.mode==='swing'?.35:1):0,toe=pose.list[pose.at[f.side+'_Toe0']];
      f.toe=(f.toe??0)+(bend-(f.toe??0))*ease(28,dt);
      pose.turn(f.side+'_Toe0',q.setFromAxisAngle(v.set(Math.cos(f.psi),0,-Math.sin(f.psi)),-f.toe));void toe;
    }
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
  _bear(dt,mv){
    const {pose}=this;
    for(const [i,side,sign] of [[0,'L',1],[1,'R',-1]]){
      const h=this.palms[i],on=!!mv?.bears(i);
      if(on&&!h.on){this.toWorld(...(p=>[p.x,p.z])(pose.hold(side)),h.P);h.P.y=mv.top+.045}
      h.on=on;h.w+=((on?1:0)-h.w)*ease(on?26:12,dt);if(h.w<.02)continue;
      const goal=pose.hold(side).clone().lerp(this.toLocal(h.P,v),h.w);
      pose.reach(side,goal,{elbow:new Vector3(sign*.8,.1,-.6),fingers:new Vector3(-sign*.25,-.25,1),thumb:new Vector3(-sign,.1,0)});
    }
  }
  _hands(j){
    // On the edge while the weight comes over it. Over a wall the right arm keeps the balance.
    const on=smooth(j.u,.06,.22)*(1-smooth(j.u,.55,.78));if(on<.01)return;
    for(const [side,sign] of j.over?[['L',1]]:[['L',1],['R',-1]]){
      this.toLocal(j.edge,v);v.x+=sign*.21;v.y+=.05;v.z+=.03;
      w.copy(this.pose.hold(side));w.lerp(v,on);u3.copy(w);
      this.pose.reach(side,u3,{elbow:v.set(sign*.8,.1,-.6).clone(),fingers:v.set(-sign*.25,-.25,1).clone(),thumb:w.set(-sign,.1,0).clone()});
    }
  }
  _gaze(dt,s){
    let yaw=0,pitch=0;
    if(s.look&&!s.vault){
      const g=wrap(s.look[0]-this.yaw),wide=Math.abs(g),m=clamp(this.go??0),turns=1-smooth(Math.abs(this.toTurn??0),.12,.7)*m;
      // Looking over the shoulder is hard work. Beyond that he looks ahead. On his way he minds the way, most of all where he turns.
      yaw=clamp(g,-mix(1.05,.55,m),mix(1.05,.55,m))*(1-smooth(wide,mix(1.7,.8,m),mix(2.5,1.6,m)))*turns;pitch=clamp(-s.look[1],-.45,.55)*(1-smooth(wide,1.5,2.3));
      const calm=1-.55*running(this.speed/this.scale);yaw*=calm;pitch*=calm;
    }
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
