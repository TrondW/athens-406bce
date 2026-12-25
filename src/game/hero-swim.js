// Lykos in the water. To the knee it splashes and holds him back, to the waist
// he wades with his arms out, and where he would no longer stand he pushes off
// and swims (living/swimming.js has the strokes and the numbers).
import {Quaternion,Vector3} from 'three';
import {axes} from './hero-pose.js';
import {emit} from './bus.js';
import {clamp,mix,smooth,wrap} from './hero-gait.js';
import {findHold} from './hero-climb.js';
import {HEAVY,TURN,Swimmer,offing,stroke} from '../living/swimming.js';
export * from '../living/swimming.js';

const {X,Y}=axes,TAU=Math.PI*2;
const b=new Vector3(),e=new Vector3(),f=new Vector3(),th=new Vector3();
const still=[],stood=new Vector3(),hip=new Vector3(),goal=new Vector3(),q=new Quaternion();
/**
 * What the water does to a pose that is already drawn. pose: hero-pose.js.
 * s: Swimmer. S: the water over his origin, metres of the 1.8 m body.
 * phase: of his steps.
 */
export function afloat(pose,s,S,phase=0){
  const w=smooth(s.w.x,0,1),d=S,wade=smooth(d,.48,.92)*(1-w);
  if(wade>.004){
    // Arms out over the water, the weight thrown into each step.
    const sway=Math.sin(TAU*(phase+.1));
    for(const n of ['Spine','Spine1','Spine2']){pose.bend(n,Y,.055*sway*wade);pose.bend(n,X,.022*wade)}pose.bend('Neck',Y,-.09*sway*wade);pose.bend('Head',Y,-.07*sway*wade);
    for(const [side,x] of [['L',1],['R',-1]]){
      const u=pose.P(side+'_UpperArm');goal.set(u.x+x*(.34+.03*sway*x),Math.max(d+.10,1.0)+.03*Math.cos(TAU*(phase+.1))*x,u.z+.15-.13*sway*x);
      b.copy(pose.hold(side)).lerp(goal,wade);e.set(x*.6,-1,-.75);f.set(x*.8,-.12,.8);th.set(-x*.7,.35,.7);
      if(wade>.45)pose.reach(side,b,{elbow:e,fingers:f,thumb:th});else pose.reach(side,b,{elbow:e});
    }
  }
  if(w>.002){
    const {list}=pose;for(let i=0;i<list.length;i++)(still[i]??=new Quaternion()).copy(list[i].q);hip.copy(stood.copy(pose.P('Pelvis')));
    pose.rest();stroke(over(pose),{S,phase:s.phase,lie:s.lie.x,time:s.t});goal.copy(pose.P('Pelvis'));
    for(let i=1;i<list.length;i++){q.copy(still[i]).slerp(list[i].q,w);list[i].q.copy(q)}
    pose.refresh();pose.move('Pelvis',hip.lerp(goal,w));
  }
  const open=Math.max(w,wade);if(open>.02)for(const side of ['L','R'])pose.grip(side,mix(.34,.07,open));
}
/** The pose as it was before the water changed it: what comes next goes on from there. */
const standing=pose=>{if(!still.length)return;const {list}=pose;for(let i=1;i<list.length;i++)list[i].q.copy(still[i]);pose.refresh();pose.move('Pelvis',stood)};
const over=pose=>pose._swims??={at:n=>pose.P(n),bend:(n,x,v)=>pose.bend(n,x,v),limb:(...v)=>pose.limb(...v),reach:(...v)=>pose.reach(...v),move:(n,p)=>pose.move(n,p)};

// ---- Lykos ----
/** Something in his arms or a horse by the rein: so far he goes in, and no further. */
const KEEPS=.86;
export class Swim{
  constructor(hero){this.hero=hero;this.s=new Swimmer();this.off={};this.way=0;this.spin=0;this.held=0;this.told=0;this.peer=0;this.edge=null}
  reset(){this.s.reset();this.edge=this.heave=null;this.spin=0;this.s.height=this.hero.body?.height??1;this.feel();if(this.s.on)this.s.w.set(1);this.way=this.hero.heading}
  get on(){return this.s.on}
  feel(){const w=this.hero.walker;return this.s.feel(w.seaLevel-w._feetY)}
  /** Before every step of the capsule. want: what the keys say, null while he is not his own master. */
  step(dt,want){
    const {hero:h,s}=this,w=h.walker,p=w.worldPos;this.go=want?.amount>.05;
    if(!Number.isFinite(w.seaLevel)||!w._isGrounded&&!s.on)return false;
    const was=s.on;if(this.feel()){
      if(s.on){this.way=h.heading;this.spin=0;this.sea?.ring(p.x,p.z,1.2);h._drop();h.gesture=null;h.motion.gesture=null;w.isCrouching=false}
      emit('swim',{what:s.on?'in':'out',tired:s.tired});
    }
    this.top=s.step(dt,{speed:Math.hypot(w.velocity.x,w.velocity.z),go:this.go,hard:!!(want?.run||want?.sprint)});
    if(s.tired&&!this.spent)emit('swim',{what:'tired'});this.spent=s.tired;void was;
    if(s.on)offing(p.x,p.z,this.off,true);return s.on;
  }
  /** How fast he goes on foot. yaw: where to. */
  walk(top,yaw){
    const {s,hero:h}=this,k=s.height;if(s.depth<=0&&s.heavy<=0)return top;
    top=s.walk(top);
    if(s.depth>.45*k&&(h.held||h.horse?.state==='led'||h.horse?.ridden))top*=this.shut(yaw,s.depth,KEEPS*k);
    return top;
  }
  /** 1: go on. 0: that way it gets deeper than he can use, with a load or a horse. */
  shut(yaw,depth,most){const p=this.hero.walker.worldPos,o=offing(p.x,p.z,this.off,true);return 1-smooth(depth,most-.22,most)*smooth(Math.sin(yaw)*o.x+Math.cos(yaw)*o.z,-.05,.35)}
  /** The speed of a swimmer: he turns in a bow, glides, and far out the current is stronger than he. The same at any number of pictures a second. */
  steer(dt,want,out){
    const {hero:h,s,off}=this,v=h.walker.velocity,n=Math.max(1,Math.ceil(dt*120-1e-6)),step=dt/n,go=this.go?Math.min(1,want.amount):0,out_=off.out;
    const goal=go?Math.atan2(want.x,want.z):this.way,back=.34*smooth(out_,TURN.slack+14,TURN.stop+10),shut=smooth(out_,TURN.slack,TURN.stop);
    let {x:vx,z:vz}=v,mx=0,mz=0;
    for(let i=0;i<n;i++){
      const now=Math.hypot(vx,vz),gap=wrap(goal-this.way),most=mix(2.6,1.5,smooth(now,.2,.9)),r=go?Math.sign(gap)*Math.min(most,2.6*Math.abs(gap)):0;
      this.spin+=(r-this.spin)*(1-Math.exp(-7*step));this.way=wrap(this.way+this.spin*step);
      const top=go*this.top*mix(.30,1,smooth(Math.cos(gap),-.2,.85));let gx=Math.sin(this.way)*top,gz=Math.cos(this.way)*top;
      const away=Math.max(0,gx*off.x+gz*off.z)*shut+back;gx-=off.x*away;gz-=off.z*away;
      const k=1-Math.exp(-(go?2.3:1.25)*step),ux=vx,uz=vz;vx+=(gx-vx)*k;vz+=(gz-vz)*k;mx+=(ux+vx)/2;mz+=(uz+vz)/2;
    }
    if(!go&&back<.01&&Math.hypot(vx,vz)<.02)vx=vz=0;
    if(out_>TURN.word&&go&&Math.sin(goal)*off.x+Math.cos(goal)*off.z>.3&&s.t-this.told>20){this.told=s.t;emit('swim',{what:'far'})}
    h.heading=this.way;h.aim=go?this.way:null;h.face=null;h.force.x=h.force.z=0;out.x=vx;out.z=vz;out.mx=mx/n;out.mz=mz/n;return out;
  }
  /** From a mole or a ship's side into the water. height: metres fallen. True if it was water. */
  plunge(height){
    const {hero:h,s}=this,w=h.walker,p=w.worldPos,d=w.seaLevel-w._feetY;if(!(d>.5*s.height))return false;
    this.feel();if(s.on){s.w.x=Math.max(s.w.x,.35);this.way=h.heading}
    s.dip.v-=clamp(1.5*Math.sqrt(Math.max(0,height)),0,3.6);s.wet=1;s.heavy=HEAVY;this._sea()?.splash(p.x,p.z,smooth(height,.1,2.5));emit('land',{height:Math.min(height,.3),water:true});w._onFootstep?.('water',true,true);return true;
  }
  _sea(){if(this.sea||this.loading||!this.hero.body)return this.sea;this.loading=import('./hero-ripples.js').then(m=>{this.sea=new m.Ripples(this.hero)}).catch(e=>console.warn('[swim]',e));return null}
  /** After the pose of the picture is drawn, before it goes to the bones. */
  draw(dt,m){
    const {s,hero:h}=this,w=h.walker,p=w.worldPos;if(s.depth<=0&&s.w.x<.002&&s.wet<=0){if(this.damp){this.damp=0;this.soak(0)}this.sea?.step(dt);return}
    const sea=this._sea(),k=m.scale,lift=(s.swell(p.x,p.z)+s.dip.x)*smooth(s.w.x,.2,1);
    if(s.depth>.4||s.w.x>.002)afloat(h.body.pose,s,(w.seaLevel+lift-m.y)/k,m.phase);
    this.soak(s.wet);
    if(sea){sea.follow(dt,s,m);sea.step(dt)}
  }
  /** Wet cloth, hair and skin are darker and shine: only colours and roughness are changed, no shader. */
  soak(wet){
    const parts=this.hero.body?.parts;if(!parts||Math.abs(wet-(this.damp??0))<.004&&wet>0&&wet<1)return;this.damp=wet;
    this.dyes??=[['chiton',.50,-.30],['curls',.55,-.25],['body',.90,-.30],['chest',.90,-.12],['bag',.62,-.25],['cap',.60,-.2],['shoes',.60,-.25]].flatMap(([n,c,r])=>[parts[n]?.material].flat().filter(Boolean).map(m=>({m,c,r,color:m.color.clone(),rough:m.roughness})));
    for(const d of this.dyes){d.m.color.copy(d.color).multiplyScalar(mix(1,d.c,wet));if(d.rough!==undefined)d.m.roughness=clamp(d.rough+d.r*wet,.25,1)}
  }
  /** A hold in front of him, a quay or a mole; looked for a few times a second. */
  shore(again=false){
    const {hero:h,s}=this;if(!s.on||h.vault||h.locked||this.heave)return this.edge=null;
    if(!again&&s.t-this.peer<.25&&s.t>=this.peer)return this.edge;this.peer=s.t;
    const w=h.walker,y=w._feetY;w._feetY=w.seaLevel-REACH*s.height;let l=null;
    try{for(const yaw of h._ways())if((l=findHold(w,h.world,yaw,.6))&&!l.barred&&l.kind==='up')break;else l=null}finally{w._feetY=y}
    return this.edge=l;
  }
  /** E or the jump at an edge: he kicks himself up to it. go: false asks only whether there is one. */
  out(go){const l=this.shore(go);if(!l||!go)return !!l;const w=this.hero.walker;this.heave={t:0,y:w._feetY,to:w.seaLevel-REACH*this.s.height,l};this.s.dip.v+=.5;this.hero._drop();return true}
  /** While the hands lead. True as long as he is being drawn up to the edge. */
  carry(dt){
    const {hero:h,s,heave:u}=this,w=h.walker;if(!u){if(h.vault&&(s.w.x>.001||s.depth>0)){this.feel();s.on=false;s.step(dt)}return false}
    u.t+=dt;const k=smooth(u.t,0,.42),v=w.velocity;s.step(dt);v.multiplyScalar(Math.exp(-6*dt));w._feetY=mix(u.y,u.to,k);w.worldPos.y=w._feetY+w.eyeHeight;w._velY=0;w._isGrounded=true;h.heading=this.way=h.face=u.l.yaw;h.aim=null;
    if(u.t>=.42){const l=this.shoreFrom(u.l.yaw);this.heave=null;s.on=false;if(l){standing(h.body.pose);h._climb(l)}emit('swim',{what:'out',climbed:!!l})}
    return true;
  }
  shoreFrom(yaw){const h=this.hero,l=findHold(h.walker,h.world,yaw,.6);return l&&!l.barred?l:null}
}
/** He kicks himself up: so far under the water his feet are when his hands find the edge. */
const REACH=.52;
