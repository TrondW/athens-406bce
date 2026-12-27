// Lykos in the water. To the knee it splashes and holds him back, to the waist
// he wades with his arms out, and where he would no longer stand he pushes off
// and swims (living/swimming.js has the strokes and the numbers).
import {Quaternion,Vector3} from 'three';
import {axes} from './hero-pose.js';
import {emit} from './bus.js';
import {clamp,mix,smooth,wrap} from './hero-gait.js';
import {findHold} from './hero-climb.js';
import {HEAVY,Round,TURN,Swimmer,offing} from '../living/swimming.js';
export * from '../living/swimming.js';

const {X,Y,Z}=axes,TAU=Math.PI*2;
const b=new Vector3(),e=new Vector3(),f=new Vector3(),th=new Vector3();
const still=[],stood=new Vector3(),hip=new Vector3(),goal=new Vector3(),q=new Quaternion();
/**
 * What the water does to a pose that is already drawn. pose: hero-pose.js.
 * s: Swimmer. S: the water over his origin, metres of the 1.8 m body.
 * phase: of his steps. goes: 0 he stands in it, 1 he pushes on through it.
 */
export function afloat(pose,s,S,phase=0,goes=1){
  const w=smooth(s.w.x,0,1),d=S,walks=smooth(d,.48,.92)*(1-w),rests=smooth(d,.62,.98)*(1-w),wade=mix(rests,walks,goes),t=s.t;
  if(wade>.004){
    // Going, his arms are out over the water and the weight is thrown into each step. Standing, they lie on it and drift.
    const sway=Math.sin(TAU*(phase+.1))*goes;
    for(const n of ['Spine','Spine1','Spine2']){pose.bend(n,Y,.055*sway*wade);pose.bend(n,X,.022*wade*goes)}pose.bend('Neck',Y,-.09*sway*wade);pose.bend('Head',Y,-.07*sway*wade);
    for(const [side,x] of [['L',1],['R',-1]]){
      const u=pose.P(side+'_UpperArm'),o=x*.9+t;goal.set(u.x+x*(.34+.03*sway*x),Math.max(d+.10,1.0)+.03*Math.cos(TAU*(phase+.1))*x,u.z+.15-.13*sway*x);
      b.set(u.x+x*(.17+.055*Math.sin(o*.83)),Math.max(d+.004+.010*Math.sin(o*1.25),.80),u.z+.30+.050*Math.cos(o*.67+x));goal.lerp(b,1-goes);
      b.copy(pose.hold(side)).lerp(goal,wade);e.set(x*.6,-1,-.75);f.set(x*mix(.10+.18*Math.sin(o*.83),.8,goes),mix(-.02,-.12,goes),mix(1,.8,goes)).normalize();th.set(-x*mix(1,.7,goes),.35*goes+.10*Math.sin(o*1.1)*(1-goes),mix(.15,.7,goes));
      if(wade>.45)pose.reach(side,b,{elbow:e,fingers:f,thumb:th,turn:smooth(wade,.45,.9)});else pose.reach(side,b,{elbow:e,turn:0});
    }
  }
  if(w>.002){
    const {list}=pose;for(let i=0;i<list.length;i++)(still[i]??=new Quaternion()).copy(list[i].q);hip.copy(stood.copy(pose.P('Pelvis')));
    pose.rest();swims(pose,{S,phase:s.phase,lie:s.lie.x,time:s.t});goal.copy(pose.P('Pelvis'));
    for(let i=1;i<list.length;i++){q.copy(still[i]).slerp(list[i].q,w);list[i].q.copy(q)}
    pose.refresh();pose.move('Pelvis',hip.lerp(goal,w));
  }
  const open=Math.max(w,wade);if(open>.02)for(const side of ['L','R'])pose.grip(side,mix(.34,.07,open));
}
/** The pose as it was before the water changed it: what comes next goes on from there. */
const standing=pose=>{if(!still.length)return;const {list}=pose;for(let i=1;i<list.length;i++)list[i].q.copy(still[i]);pose.refresh();pose.move('Pelvis',stood)};

/**
 * A grown man's strokes; Mikon's are in living/swimming.js. pose lies at rest. lie: 0 he treads water, 1 he goes.
 * Going he lies level and rolls from one side to the other with every arm, shoulders further than hips; the water stands at his
 * chin, and once in two arms the head rolls with him and the face comes round for air, one cheek in the water. The head is not
 * put under: on the vases it never is. As a hand goes in he is lifted a little and slides over it.
 */
export function swims(pose,{S,phase=0,lie=1,time=0}){
  const up=1-lie,turn=Math.cos(TAU*(phase-.80)),roll=.54*turn*lie,tread=time*1.02,air=smooth(Math.cos(TAU*(phase-.74)),.25,.88)*lie,bob=.020*Math.sin(TAU*2*tread*.5);
  pose.move('Pelvis',b.set(0,S+mix(-.555+bob,-.090+.018*Math.sin(TAU*(2*phase-.10)),lie),mix(-.03,-.40,lie)));
  pose.bend('Pelvis',X,mix(.20,1.45,lie));pose.bend('Pelvis',Z,roll*.55);pose.bend('Pelvis',Y,.05*Math.sin(TAU*tread)*up);
  for(const n of ['Spine','Spine1','Spine2']){pose.bend(n,X,mix(-.05,-.090,lie));pose.bend(n,Z,roll*.27)}
  // He looks ahead over the water, and to his left when the left arm comes over.
  pose.bend('Neck',X,mix(-.04,-.46,lie)+.10*air);pose.bend('Head',X,mix(-.06,-.40,lie)+.22*air);pose.bend('Neck',Z,-roll*(.60-.30*air));pose.bend('Head',Z,-roll*(.76-.44*air)+.10*air);
  pose.bend('Neck',Y,.42*air);pose.bend('Head',Y,.72*air+.10*Math.sin(time*.7)*up);
  for(const [side,x] of [['L',1],['R',-1]]){
    // ---- legs: each beat begins in the hip, the knee gives and the shin whips after it; or treading, one shin after the other in a circle ----
    const h=pose.P(side+'_Thigh'),beat=TAU*(3*phase+(x>0?0:.5)),round=TAU*tread*x+(x>0?0:Math.PI),down=.09+.25*Math.sin(beat),long=.835-.075*smooth(Math.sin(beat-1.9),-.4,1);
    b.set(x*.015,-long*Math.sin(down),-long*Math.cos(down));e.set(x*(.17+.13*Math.cos(round)),-.60+.095*Math.cos(round+.6),.13+.21*Math.sin(round));b.lerp(e,up).add(h);
    e.set(x*mix(.10,.62,up),mix(-1,.10,up),mix(-.10,1,up));pose.limb(side+'_Thigh',side+'_Calf',side+'_Foot',b,e);pose.bend(side+'_Foot',X,mix(.35+.22*Math.sin(round),.92+.18*Math.sin(beat-1.2),lie));
    // ---- arms: over the water and long through it; or the forearms in flat eights, the palms leaning into each sweep ----
    const v=ARM.at(phase+(x>0?0:.5)),s=pose.P(side+'_UpperArm'),o=TAU*(time*.92)+(x>0?0:.35),out=Math.sin(o);
    b.set(s.x+x*v[0],S+v[1],s.z+v[2]);e.set(s.x+x*(.115+.165*out),S-.155+.035*Math.sin(2*o),s.z+.34-.05*out);b.lerp(e,up);
    e.set(x*mix(.75,.72,up),mix(mix(.15,1.72,v[6]),-.80,up),mix(-.15+.68*v[6],-.35,up));
    f.set(x*mix(v[3],.18+.62*out,up),mix(v[4],-.10,up),mix(v[5],1,up));th.set(-x,mix(0,.62*Math.cos(o),up),mix(.12,.1+.5*out,up));
    // Recover from the elbow. Lead the outstretched hand down into
    // the sea with the forearm instead of folding the wrist backwards.
    const fore=side+'_Forearm',hand=side+'_Hand';
    f.normalize();
    goal.copy(b).addScaledVector(f,-.078);
    pose.limb(side+'_UpperArm',fore,hand,goal,e);
    goal.subVectors(pose.P(hand),pose.P(fore)).normalize();
    f.lerp(goal,.58+.16*v[6]*lie).normalize();
    pose.reach(side,b,{elbow:e,fingers:f,thumb:th,brace:.79,seedGrip:true});
  }
}
// One arm, from the hand going in: outwards of the shoulder, over the water, ahead of the shoulder; which way the fingers point (out, up, ahead); how far the elbow is lifted.
const ARM=new Round([
  [.00, .010,-.03, .54, .00,-.20, 1.0,.35],[.12, .010,-.12, .56, .00,-.30, 1.0,.20],[.27, .055,-.38, .40, .00,-.90, .45,.05],[.42,-.015,-.52, .06, -.10,-1.0,.05,.05],
  [.55, .055,-.34,-.33, .00,-.75,-.60,.20],[.64, .125,-.05,-.40, .10,-.45,-.90,.75],[.73, .265, .075,-.22, .20,-.90,-.25,1.0],[.83, .305, .095, .08, .05,-.62, .75,1.0],[.93, .135, .09, .40, .00,-.32, 1.0,.75]]);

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
    s.dip.v-=clamp(1.75*Math.sqrt(Math.max(0,height)),0,3.6);s.wet=1;s.heavy=HEAVY;this._sea()?.splash(p.x,p.z,smooth(height,.1,2.5));emit('land',{height:Math.min(height,.3),water:true});w._onFootstep?.('water',true,true);return true;
  }
  _sea(){if(this.sea||this.loading||!this.hero.body)return this.sea;this.loading=import('./hero-ripples.js').then(m=>{this.sea=new m.Ripples(this.hero)}).catch(e=>console.warn('[swim]',e));return null}
  /** After the pose of the picture is drawn, before it goes to the bones. */
  draw(dt,m){
    const {s,hero:h}=this,w=h.walker,p=w.worldPos;if(s.depth<=0&&s.w.x<.002&&s.wet<=0){if(this.damp){this.damp=0;this.soak(0)}this.sea?.step(dt);return}
    const sea=this._sea(),k=m.scale,lift=(s.swell(p.x,p.z)+s.dip.x)*smooth(s.w.x,.2,1);
    if(s.depth>.4||s.w.x>.002){this.goes=(this.goes??0)+(smooth(m.speed,.08,.45)-(this.goes??0))*(1-Math.exp(-5.5*dt));afloat(h.body.pose,s,(w.seaLevel+lift-m.y)/k,m.phase,this.goes)}
    this.soak(s.wet);
    if(sea){sea.follow(dt,s,m);sea.step(dt)}
  }
  /** Wet cloth, hair and skin are darker and shine: only colours and roughness are changed, no shader. */
  soak(wet){
    const {body}=this.hero;if(!body?.soak||Math.abs(wet-(this.damp??0))<.004&&wet>0&&wet<1)return;this.damp=wet;body.soak(wet); // what takes on water, and how much, each part says itself (hero-parts.js)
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
