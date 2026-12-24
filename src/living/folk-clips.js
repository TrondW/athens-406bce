// Movements for the townspeople. Rocketbox recordings (MIT) supply walking,
// talking, listening, waiting and sitting. The work below is posed here by
// reaching the hands to the tool, because no recording of it exists.
//
// Work attested on Attic vases and terracottas: drop spinning with a distaff
// (Boston 13.189 and many lekythoi), two-handed pounding in a tall mortar,
// kneading at a trough (Boeotian terracottas), men leaning on a stick, prayer
// with raised hands, knucklebones, the potter at his wheel. The timing and
// posture of every one is our own.
import * as T from 'three';
import {groundSeats} from './ground-seat.js';
import {stick,STICK} from './folk-gait.js';

export const TOOLS=3;
const V=(x,y,z)=>new T.Vector3(x,y,z),up=V(0,1,0);

/** A body in its rest pose that can be bent and read back as skinning matrices. */
export class Rig{
  constructor(scene,mesh){
    this.root=new T.Group();this.root.add(scene);this.root.updateMatrixWorld(true);
    this.scene=scene;this.mixer=new T.AnimationMixer(scene);
    const skeleton=mesh.skeleton;
    // The two bodies export a different spare joint. Keep the 80 they share.
    this.list=skeleton.bones.filter(b=>b.name!=='neutral_bone');
    this.names=this.list.map(b=>b.name.replace('Bip01_',''));
    this.bones=Object.fromEntries(this.list.map((b,i)=>[this.names[i],b]));
    this.index=Object.fromEntries(this.names.map((n,i)=>[n,i]));
    this.rest=this.list.map(b=>b.matrixWorld.clone());
    this.inverse=this.rest.map(m=>m.clone().invert());
    this.start=[];scene.traverse(o=>o.isBone&&this.start.push([o,o.position.clone(),o.quaternion.clone()]));
    this.tools=Array.from({length:TOOLS},()=>new T.Matrix4());
    this.columns=this.list.length+TOOLS;
    this.q=new T.Quaternion();this.p=new T.Quaternion();this.m=new T.Matrix4();
  }
  relax(){
    this.mixer.stopAllAction();
    for(const [o,p,q] of this.start){o.position.copy(p);o.quaternion.copy(q)}
    this.root.updateMatrixWorld(true);
  }
  play(clip){
    this.relax();
    this.action=this.mixer.clipAction(clip);this.action.reset().play();this.clip=clip;this.clean=null;
  }
  at(t){
    // The mixer leaves a joint alone whose value is the same as in the last
    // frame. Whatever was drawn on top of it must be gone by then.
    if(this.clean)for(const [o,p,q] of this.clean){o.position.copy(p);o.quaternion.copy(q)}
    this.action.time=0;this.mixer.setTime(Math.min(Math.max(0,t),this.clip.duration-1e-4));
    if(this.clean)for(const [o,p,q] of this.clean){p.copy(o.position);q.copy(o.quaternion)}else this.clean=this.start.map(([o])=>[o,o.position.clone(),o.quaternion.clone()]);
    this.root.updateMatrixWorld(true);
    for(const m of this.tools)m.identity();
  }
  pos(n,out=V()){return out.setFromMatrixPosition(this.bones[n].matrixWorld)}
  turn(n,q){
    const b=this.bones[n];b.parent.getWorldQuaternion(this.p);
    b.quaternion.premultiply(this.q.copy(this.p).invert().multiply(q).multiply(this.p));b.updateMatrixWorld(true);
  }
  swing(n,from,to){this.turn(n,new T.Quaternion().setFromUnitVectors(from.clone().normalize(),to.clone().normalize()))}
  bend(n,axis,angle){this.turn(n,new T.Quaternion().setFromAxisAngle(axis,angle))}
  /** Two-bone reach: upper joint, middle joint, end joint. */
  limb(a,b,c,goal,pole){
    const s=this.pos(a),e=this.pos(b),h=this.pos(c),u=s.distanceTo(e),l=e.distanceTo(h);
    const d=goal.clone().sub(s),n=T.MathUtils.clamp(d.length(),Math.abs(u-l)+.01,(u+l)*.995);d.normalize();
    const x=(u*u-l*l+n*n)/(2*n),y=Math.sqrt(Math.max(0,u*u-x*x));
    const side=pole.clone().addScaledVector(d,-pole.dot(d)).normalize();
    const elbow=s.clone().addScaledVector(d,x).addScaledVector(side,y);
    this.swing(a,e.sub(s),elbow.clone().sub(s));
    const e2=this.pos(b);
    this.swing(b,this.pos(c).sub(e2),s.clone().addScaledVector(d,n).sub(e2));
  }
  /** Point the fingers along f with the index finger towards k. */
  palm(side,f,k){
    const h=this.pos(side+'_Hand'),a=this.pos(side+'_Finger2').sub(h).normalize();
    const b=this.pos(side+'_Finger1').sub(this.pos(side+'_Finger4'));
    const frame=(x,y)=>{const z=x.clone().cross(y).normalize();return new T.Matrix4().makeBasis(x,z.clone().cross(x).normalize(),z)};
    const now=frame(a,b),then=frame(f.clone().normalize(),k);
    this.turn(side+'_Hand',new T.Quaternion().setFromRotationMatrix(then.multiply(now.invert())));
  }
  /** Unit vector out of the palm. */
  inward(side){
    const h=this.pos(side+'_Hand'),f=this.pos(side+'_Finger2').sub(h),i=this.pos(side+'_Finger1').sub(this.pos(side+'_Finger4'));
    return f.cross(i).normalize().multiplyScalar(side==='L'?1:-1);
  }
  grip(side,amount){
    const n=this.inward(side),axis=this.pos(side+'_Finger2').sub(this.pos(side+'_Hand')).cross(n).normalize();
    for(const f of [1,2,3,4])for(const e of ['','1','2'])if(this.bones[`${side}_Finger${f}${e}`])this.bend(`${side}_Finger${f}${e}`,axis,amount*(e?1.1:.95));
  }
  hold(side){
    const h=this.pos(side+'_Hand'),k=this.pos(side+'_Finger2');
    // The middle of a closed hand lies on the palm side of the knuckles.
    const n=this.inward(side);
    return h.lerp(k,.86).addScaledVector(n,.028);
  }
  /** Bring the closed hand to a point. */
  reach(side,goal,{elbow=V(side==='L'?.5:-.5,-.7,-.5),fingers=null,thumb=null,close=.9}={}){
    const target=goal.clone();
    for(let i=0;i<3;i++){
      this.limb(side+'_UpperArm',side+'_Forearm',side+'_Hand',target,elbow);
      if(fingers)this.palm(side,fingers,thumb);
      target.add(goal).sub(this.hold(side));
    }
    if(close)this.grip(side,close);
  }
  tool(i,at,along=up,face=V(0,0,1)){
    const y=along.clone().normalize(),x=y.clone().cross(face).normalize(),z=x.clone().cross(y);
    this.tools[i].makeBasis(x,y,z).setPosition(at);
  }
  /** Rows of every skinning matrix, twelve numbers for each joint. */
  write(out,at){
    const put=(m)=>{const e=m.elements;for(let r=0;r<3;r++)for(let c=0;c<4;c++)out[at++]=e[c*4+r]};
    this.list.forEach((b,i)=>put(this.m.multiplyMatrices(b.matrixWorld,this.inverse[i])));
    this.tools.forEach(put);
  }
}

const TAU=Math.PI*2,wave=(u,k=1,p=0)=>Math.sin(TAU*(u*k+p));
// left is +x, forward is +z. Heights are for the 1.8 m bodies.
const L=.17,forward=V(0,0,1),down=V(0,-1,0);
const stoop=(r,a)=>{for(const n of ['Spine','Spine1','Spine2'])r.bend(n,V(1,0,0),a/3);r.bend('Neck',V(1,0,0),-a*.2)};
const look=(r,p,y=0)=>{r.bend('Neck',V(1,0,0),p*.4);r.bend('Head',V(1,0,0),p*.6);if(y)r.bend('Head',up,y)};

const onGround=(r,u,back=.30)=>{
  const pelvis=r.bones.Pelvis,feet=['L','R'].map(s=>[s,r.pos(s+'_Foot').y]);
  pelvis.position.copy(pelvis.parent.worldToLocal(V(.004*wave(u),.125,-.10)));pelvis.updateMatrixWorld(true);
  for(const [s,y] of feet){const x=s==='L'?1:-1;
    r.limb(s+'_Thigh',s+'_Calf',s+'_Foot',V(x*.135,y,.50),V(x*.16,1,.15));
    r.swing(s+'_Foot',r.pos(s+'_Toe0').sub(r.pos(s+'_Foot')),V(x*.25,-.22,1))}
  stoop(r,back+.012*wave(u));look(r,-back*.55);
};
// A lifted arm keeps the roll it had at the first step. Aimed afresh from the swinging arm of every frame, it
// turned about its own bone by up to 47 degrees at each step and wrung the sleeve with it.
const still=(r,u)=>{
  const arm=['R_UpperArm','R_Forearm','R_Hand'].map(k=>r.bones[k].quaternion);
  if(!u||!r.lifted)r.lifted=arm.map(q=>q.clone());else arm.forEach((q,i)=>q.copy(r.lifted[i]));
  r.bones.R_UpperArm.updateMatrixWorld(true);
};
const holdNeck=r=>{const h=r.pos('R_UpperArm');r.reach('R',V(h.x+.015,h.y-.045,h.z+.205),{elbow:V(-.6,-1,.1),fingers:V(.55,.55,-.45),thumb:V(.5,.2,.8),close:.95})};
// No recording of a run is at hand, so it is drawn from joint curves: one
// stride from the landing of the left foot, for a man who covers 2.8 m a second.
// Degrees from the plumb line for the thigh, bend of the knee, pitch of the
// foot (toes up is more), drawn from memory of published curves and fitted to
// this body by eye. A foot bears for a third of the stride: 31 per cent were
// measured in runners, 62 in walkers ("Biomechanics of walking, running, and
// sprinting", Am. J. Sports Medicine 8, 1980, PubMed 7416353, abstract).
// Bare feet land flat. The body is lowest over the bent leg and highest between
// two steps, when both feet are in the air.
const SWING=[.34,.42,.52,.63,.74,.84,.93,1],THIGH=[-24,-21,-5,16,33,40,34,26],KNEE=[22,46,84,97,80,47,22,15],PITCH=[-50,-74,-80,-60,-31,-8,5,3];
/** A smooth line through marks that are not evenly spaced. */
const through=(x,y)=>{const n=x.length,m=y.map((_,i)=>i&&i<n-1?(y[i+1]-y[i-1])/(x[i+1]-x[i-1]):i?(y[i]-y[i-1])/(x[i]-x[i-1]):(y[1]-y[0])/(x[1]-x[0]));
  return t=>{let i=0;while(i<n-2&&t>x[i+1])i++;const h=x[i+1]-x[i],u=(t-x[i])/h,v=u*u,w=v*u;return (2*w-3*v+1)*y[i]+(w-2*v+u)*h*m[i]+(3*v-2*w)*y[i+1]+(w-v)*h*m[i+1]}};
const thighAt=through(SWING,THIGH),kneeAt=through(SWING,KNEE),pitchAt=through(SWING,PITCH);
export const RUN={span:2.05,duty:.34,ahead:.225,high:.851,rise:.030};
function jog(r,u){
  const {span,duty:D,ahead,high,rise}=RUN,rad=Math.PI/180,phi=((u-r.lands)%1+1)%1,smooth=T.MathUtils.smoothstep,S=n=>r.rest[r.index[n]].elements,size=S('Pelvis')[13]/.895;
  const pelvis=r.bones.Pelvis,top=Math.cos(TAU*2*(phi-D/2-.25)),lead=Math.cos(TAU*(phi-.95)),over=Math.cos(TAU*(phi-D/2));
  pelvis.position.copy(pelvis.parent.worldToLocal(V(.010*over,(high+rise*top)*size,.02)));pelvis.updateMatrixWorld(true);
  // The hip of the leg that swings forward comes with it, and drops when the other bears.
  r.bend('Pelvis',up,-.07*lead);r.bend('Pelvis',forward,.055*over);r.bend('Pelvis',V(1,0,0),.05);
  const m=r.m.multiplyMatrices(r.bones.Spine2.matrixWorld,r.inverse[r.index.Spine2]).elements,lean=.155+.02*top-Math.atan2(m[6],m[5]);
  for(const n of ['Spine','Spine1','Spine2']){r.bend(n,up,.070*lead);r.bend(n,forward,-.022*over);r.bend(n,V(1,0,0),lean/3)}
  r.bend('Neck',up,-.08*lead);r.bend('Head',up,-.08*lead);look(r,-.13-.02*top);
  const H=.102,ball=.138,heel=.055,foot=a=>a>0?[-heel+heel*Math.cos(a)-H*Math.sin(a),H*Math.cos(a)+heel*Math.sin(a)]:[ball-ball*Math.cos(a)-H*Math.sin(a),H*Math.cos(a)-ball*Math.sin(a)];
  for(const [s,x,t] of [['L',1,phi],['R',-1,(phi+.5)%1]]){
    const hip=r.pos(s+'_Thigh'),l1=hip.distanceTo(r.pos(s+'_Calf')),l2=r.pos(s+'_Calf').distanceTo(r.pos(s+'_Foot')),drawn=t=>{const h=thighAt(t)*rad,k=h-kneeAt(t)*rad,tall=(high+rise*Math.cos(TAU*2*(t-D/2-.25)))*size;return [l1*Math.sin(h)+l2*Math.sin(k)+.02,tall-l1*Math.cos(h)-l2*Math.cos(k)]};
    // On the ground the foot goes back with the ground. The drawn swing is bent to leave it and to meet it.
    const down=t=>{const a=t<.04?3*(1-t/.04):-50*Math.min(1,Math.max(0,(t-.11)/(D-.11)))**1.8,p=foot(a*rad);return [ahead-span*t+p[0],p[1],a]};
    let z,y,a;
    if(t<D)[z,y,a]=down(t);
    else{const k=(t-D)/(1-D),e0=1-smooth(k,0,.55),e1=smooth(k,.5,1),A=drawn(D),B=down(D),C=drawn(1),E=down(0);[z,y]=drawn(t);z+=(B[0]-A[0])*e0+(E[0]-C[0])*e1;y+=(B[1]-A[1])*e0+(E[1]-C[1])*e1;a=pitchAt(t)}
    r.limb(s+'_Thigh',s+'_Calf',s+'_Foot',V(x*.075,y,z),V(x*.08,.1,1));
    const f=r.pos(s+'_Toe0').sub(r.pos(s+'_Foot')),q=Math.atan2(-S(s+'_Foot')[13]+S(s+'_Toe0')[13],Math.hypot(S(s+'_Toe0')[12]-S(s+'_Foot')[12],S(s+'_Toe0')[14]-S(s+'_Foot')[14]))+a*rad;
    r.swing(s+'_Foot',f,V(x*.13*Math.cos(q),Math.sin(q),Math.cos(q)));
    if(t<D+.08&&a<0)r.bend(s+'_Toe0',V(1,0,0),.8*a*rad*(1-smooth(t,D,D+.08)));
    // Arms against the legs, elbows at a right angle: the hand passes clear of the hip and comes up before the breast.
    const w=-Math.cos(TAU*(t-.95)),A=(-9+31*w)*rad,b=(86+13*w)*rad,sh=r.pos(s+'_UpperArm'),el=r.pos(s+'_Forearm'),n1=sh.distanceTo(el),n2=el.distanceTo(r.pos(s+'_Hand')),elbow=V(sh.x+x*(.17-.09*w)*n1,sh.y-n1*Math.cos(A)*.985,sh.z+n1*Math.sin(A));
    const inward=.10+.32*w,hand=V(elbow.x-x*n2*inward,elbow.y-n2*Math.cos(A+b),elbow.z+n2*Math.sin(A+b)*Math.sqrt(1-inward*inward)),mid=sh.clone().add(hand).multiplyScalar(.5);
    r.limb(s+'_UpperArm',s+'_Forearm',s+'_Hand',hand,elbow.clone().sub(mid));r.palm(s,hand.clone().sub(elbow).normalize().add(V(-x*.12,.05,0)),up);r.grip(s,.55);
  }
}
// A skip, drawn from joint curves like the run, for a child who goes his own height and a half in a stride: he
// lands on the ball of a foot, hops on to the same foot while the other knee flies up, and steps on to the other.
// Shares of the stride for one foot: up and down again for the hop, off for good. That there is a step, a hop and
// time in the air is Minetti's (1998, see folk-gait.js); the shares and angles are drawn by eye.
export const SKIP={span:1.95,up:.13,hop:.30,off:.52,ahead:.21,on:.10};
const FLY=[.52,.58,.64,.70,.76,.83,.91,1],LIFT_=[-26,-10,24,58,68,54,32,17],FOLD=[26,66,100,108,102,72,32,12],TOES=[-52,-62,-42,-24,-16,-10,-6,-4],
  BEAT=[-.13,0,.065,.13,.215,.30,.36,.43,.5,.565],TALL=[-.036,-.010,-.024,.020,.058,.020,-.036,-.012,-.010,-.024];
const liftAt=through(FLY,LIFT_),foldAt=through(FLY,FOLD),toesAt=through(FLY,TOES),tallAt=through(BEAT,TALL);
function skip(r,u){
  const {span,up:UP,hop,off,ahead,on}=SKIP,rad=Math.PI/180,phi=((u-r.lands)%1+1)%1,smooth=T.MathUtils.smoothstep,S=n=>r.rest[r.index[n]].elements,size=S('Pelvis')[13]/.895,high=t=>(.872+tallAt(t%.5))*size;
  const pelvis=r.bones.Pelvis,over=Math.cos(TAU*(phi-.25)),knee=Math.cos(TAU*(phi-.24)); // over: on the left leg; knee: the right one is up
  pelvis.position.copy(pelvis.parent.worldToLocal(V(.022*over,high(phi),.0)));pelvis.updateMatrixWorld(true);
  r.bend('Pelvis',up,.13*knee);r.bend('Pelvis',forward,-.035*over);r.bend('Pelvis',V(1,0,0),.02);
  for(const n of ['Spine','Spine1','Spine2']){r.bend(n,up,-.095*knee);r.bend(n,forward,.004*over);r.bend(n,V(1,0,0),.028+.012*Math.cos(TAU*2*(phi-.33)))}
  r.bend('Neck',up,.075*knee);r.bend('Head',up,.075*knee);look(r,-.10);
  const H=.102,ball=.138,heel=.055,foot=a=>a>0?[-heel+heel*Math.cos(a)-H*Math.sin(a),H*Math.cos(a)+heel*Math.sin(a)]:[ball-ball*Math.cos(a)-H*Math.sin(a),H*Math.cos(a)-ball*Math.sin(a)];
  for(const [s,x,t] of [['L',1,phi],['R',-1,(phi+.5)%1]]){
    const hip=r.pos(s+'_Thigh'),l1=hip.distanceTo(r.pos(s+'_Calf')),l2=r.pos(s+'_Calf').distanceTo(r.pos(s+'_Foot'));
    const drawn=t=>{const h=liftAt(t)*rad,k=h-foldAt(t)*rad;return [l1*Math.sin(h)+l2*Math.sin(k),high(t)-.03-l1*Math.cos(h)-l2*Math.cos(k)]};
    // Pitch of the sole on the ground: on the ball first, the heel touches, up again to leave.
    const pitch=t=>t<UP?-10*(1-smooth(t,0,.05))-44*smooth(t,.05,UP):-20*(1-smooth(t,hop,hop+.05))-50*smooth(t,.41,off)**1.5;
    const stand=(t,z)=>{const a=pitch(t),p=foot(a*rad);return [z+p[0],p[1],a]},step=t=>stand(t,ahead-span*t),land=t=>stand(t,on-span*(t-hop));
    let z,y,a;
    if(t<UP)[z,y,a]=step(t);
    else if(t<hop){const k=(t-UP)/(hop-UP),A=step(UP-1e-4),B=land(hop);z=A[0]+(B[0]-A[0])*k;y=A[1]+(B[1]-A[1])*k+.052*Math.sin(Math.PI*k);a=A[2]+(B[2]-A[2])*smooth(k,.1,1)}
    else if(t<off)[z,y,a]=land(t);
    else{const k=(t-off)/(1-off),e0=1-smooth(k,0,.5),e1=smooth(k,.55,1),A=drawn(off),B=land(off-1e-4),C=drawn(1),E=step(0);[z,y]=drawn(t);z+=(B[0]-A[0])*e0+(E[0]-C[0])*e1;y+=(B[1]-A[1])*e0+(E[1]-C[1])*e1;a=toesAt(t)+(B[2]-toesAt(off))*e0+(E[2]-toesAt(1))*e1}
    r.limb(s+'_Thigh',s+'_Calf',s+'_Foot',V(x*.070,y,z),V(x*.12,.1,1));
    const q=Math.atan2(-S(s+'_Foot')[13]+S(s+'_Toe0')[13],Math.hypot(S(s+'_Toe0')[12]-S(s+'_Foot')[12],S(s+'_Toe0')[14]-S(s+'_Foot')[14]))+a*rad;
    r.swing(s+'_Foot',r.pos(s+'_Toe0').sub(r.pos(s+'_Foot')),V(x*.14*Math.cos(q),Math.sin(q),Math.cos(q)));
    if(t<off+.06&&a<0&&!(t>UP&&t<hop))r.bend(s+'_Toe0',V(1,0,0),.75*a*rad*(1-smooth(t,off,off+.06)));
    // The arm goes up with the knee of the other side, loosely, the hand lags.
    const w=Math.cos(TAU*(t-.235)),l=Math.cos(TAU*(t-.28)),A=(6+44*w)*rad,b=(50+20*l)*rad,sh=r.pos(s+'_UpperArm'),n1=sh.distanceTo(r.pos(s+'_Forearm')),n2=r.pos(s+'_Forearm').distanceTo(r.pos(s+'_Hand')),out=.26-.04*w,elbow=V(sh.x+x*out*n1,sh.y-n1*Math.cos(A)*Math.sqrt(1-out*out),sh.z+n1*Math.sin(A)*Math.sqrt(1-out*out));
    const inward=.04+.12*w,hand=V(elbow.x-x*n2*inward,elbow.y-n2*Math.cos(A+b),elbow.z+n2*Math.sin(A+b)*Math.sqrt(1-inward*inward));
    r.limb(s+'_UpperArm',s+'_Forearm',s+'_Hand',hand,elbow.clone().sub(sh.clone().add(hand).multiplyScalar(.5)));r.palm(s,hand.clone().sub(elbow).normalize().add(V(-x*.10,.05,0)),up);r.grip(s,.30);
  }
}
// ---- Getting up from a seat, and by the same way back on to it. The feet come back under the knees, one after
// the other, the trunk swings forward over them, the hands push on the thighs, the seat lifts, and only then
// the hips and knees stretch (the four parts in Schenkman and others, Physical Therapy 70, 1990, read as an
// abstract). The first picture is the seat, the last is exactly the standing body, set forward by RISE.ahead.
export const RISE={ahead:.27,cloth:.34};
const rise=(r,u)=>{
  const a=r.seated,b=r.upright,S=T.MathUtils.smoothstep,ds=RISE.ahead,q=new T.Quaternion(),e=S(u,.40,.94),arms=S(u,.52,.96),legs=S(u,.30,.90);
  r.start.forEach(([o],i)=>{const n=o.name,k=/Clavicle|Arm|Hand|Finger/.test(n)?arms:/Thigh|Calf|Foot|Toe/.test(n)?legs:e;o.position.lerpVectors(a.bones[i][0],b.bones[i][0],k);o.quaternion.copy(q.slerpQuaternions(a.bones[i][1],b.bones[i][1],k))});
  r.root.updateMatrixWorld(true);
  const lean=S(u,.02,.36)*(1-S(u,.44,.95)),pelvis=r.bones.Pelvis,z=S(u,.14,.70),y=S(u,.33,.93),from=a.pos.Pelvis,to=b.pos.Pelvis;
  pelvis.position.copy(pelvis.parent.worldToLocal(V(from.x+(to.x-from.x)*y+.014*Math.sin(Math.PI*S(u,.3,.9)),from.y+(to.y-from.y)*y,from.z+(to.z+ds-from.z)*z)));pelvis.updateMatrixWorld(true);
  r.bend('Pelvis',V(1,0,0),.34*lean);for(const n of ['Spine','Spine1','Spine2'])r.bend(n,V(1,0,0),.15*lean);r.bend('Neck',V(1,0,0),-.10*lean);r.bend('Head',V(1,0,0),-.26*lean);
  for(const [s,x,t0,t1] of [['R',-1,.0,.15],['L',1,.08,.25]]){
    const k=S(u,t0,t1),f=a.pos[s+'_Foot'].clone().lerp(b.pos[s+'_Foot'].clone().add(V(0,0,ds)),k),toe=a.toe[s].clone().lerp(b.toe[s],k),heel=Math.sin(Math.PI*k);
    f.y+=.026*heel;r.limb(s+'_Thigh',s+'_Calf',s+'_Foot',f,V(x*(.16-.08*y),.25*(1-y)+.1,1));r.swing(s+'_Foot',r.pos(s+'_Toe0').sub(r.pos(s+'_Foot')),toe.add(V(0,-.028*heel,0)));
  }
  // Hands on the thighs, a little above the knees, as long as they can push.
  const w=S(u,.05,.26)*(1-S(u,.50,.78));
  if(w>.002)for(const [s,x] of [['L',1],['R',-1]]){
    const h=r.pos(s+'_Hand'),k=r.pos(s+'_Calf'),t=r.pos(s+'_Thigh'),on=k.lerp(t,.30).add(V(x*.012,.092,.0));
    r.limb(s+'_UpperArm',s+'_Forearm',s+'_Hand',h.lerp(on,w),V(x*.9,-.35,-.75));
  }
};
/** Bend the knees over feet that stay where they are. */
const crouch=(r,drop,back=0)=>{
  const pelvis=r.bones.Pelvis,feet=['L','R'].map(s=>[s,r.pos(s+'_Foot'),r.pos(s+'_Toe0').sub(r.pos(s+'_Foot'))]);
  pelvis.position.copy(pelvis.parent.worldToLocal(r.pos('Pelvis').add(V(0,-drop,-back))));pelvis.updateMatrixWorld(true);
  for(const [s,foot,toe] of feet){const x=s==='L'?1:-1;r.limb(s+'_Thigh',s+'_Calf',s+'_Foot',foot,V(x*.22,.1,1));r.swing(s+'_Foot',r.pos(s+'_Toe0').sub(r.pos(s+'_Foot')),toe)}
};
/** The weight on one leg, that hip high, the other knee loose and its foot set
 * forward: how men and women stand in the sculpture of the time. side: 1 left. */
const weight=(r,side,u,far=.030)=>{
  const pelvis=r.bones.Pelvis,free=side>0?'R':'L',set=side>0?'L':'R',foot=r.pos(free+'_Foot'),toe=r.pos(free+'_Toe0').sub(foot),stand=r.pos(set+'_Foot'),turn=r.pos(set+'_Toe0').sub(stand);
  pelvis.position.copy(pelvis.parent.worldToLocal(r.pos('Pelvis').add(V(side*(.042+.004*wave(u)),-.012,0))));pelvis.updateMatrixWorld(true);
  r.bend('Pelvis',V(0,0,1),side*.075);
  r.limb(set+'_Thigh',set+'_Calf',set+'_Foot',stand,V(side*.1,.1,1));r.swing(set+'_Foot',r.pos(set+'_Toe0').sub(r.pos(set+'_Foot')),turn);
  r.limb(free+'_Thigh',free+'_Calf',free+'_Foot',foot.add(V(0,.006,far)),V(-side*.10,.1,1));r.swing(free+'_Foot',r.pos(free+'_Toe0').sub(r.pos(free+'_Foot')),toe.add(V(-side*.06,-.012,0)));
  r.bend('Spine',V(0,0,1),-side*.075);r.bend('Spine2',V(0,0,1),-side*.045);r.bend('Neck',V(0,0,1),side*.05);
};
// A gown's sleeve hangs from the whole upper arm: with the elbow far out it stood like a sail (B125). A woman
// lays the hand lower on the hip and draws the elbow back.
const fist=(r,x)=>r.woman?r.reach(x>0?'L':'R',V(x*.178,.915,.06),{fingers:V(-x*.25,-.75,.6),thumb:V(-x*.2,.4,.9),elbow:V(x*.4,-.2,-1),close:.35}):r.reach(x>0?'L':'R',V(x*.172,1.015,.03),{fingers:V(-x*.35,-.5,.75),thumb:V(0,.75,.55),elbow:V(x,-.1,-.45),close:.55});
// The palm on the side of a basket, a hand's breadth over its floor.
const steady=r=>{const h=r.pos('Head');r.reach('R',V(h.x-.176,h.y+.325,h.z+.068),{elbow:V(-1,.05,.35),fingers:V(.16,.96,.05),thumb:V(.2,-.1,-1),close:.16})};
// The hand round the neck of the jar or over the end of the sack, wherever the
// load goes with the back. The point is given in the resting body.
const shouldered=r=>{
  const at=V(-.198,1.592,.200).applyMatrix4(r.inverse[r.index.Spine2]).applyMatrix4(r.bones.Spine2.matrixWorld);
  r.reach('R',at,{elbow:V(-1,-.55,.35),fingers:V(.42,.88,.18),thumb:V(.1,.15,-1),close:.5});
};
/** Where the pole rests, seen from the joint of the breast in the resting body; see `yoke` in folk-props.js. */
export const POLE=[-.150,.205,-.010];
const poled=r=>{
  r.bend('Spine1',V(0,0,1),-.03);r.bend('Head',V(0,0,1),-.04);const s=r.rest[r.index.Spine2].elements,at=V(s[12]+POLE[0],s[13]+POLE[1],s[14]+POLE[2]).applyMatrix4(r.inverse[r.index.Spine2]).applyMatrix4(r.bones.Spine2.matrixWorld);
  r.reach('R',at.add(V(-.004,-.006,.285)),{elbow:V(-.75,-1,.15),fingers:V(.55,.80,.25),thumb:V(.2,.2,-1),close:.75});
};
/** The right hand on a stick whose foot stands at f; the hand is at depth z. */
const onStick=(r,f,z)=>{
  const x=-.315,y=f.y+Math.sqrt(Math.max(.5,1.075**2-(z-f.z)**2-(x-f.x)**2)),top=V(x,y,z);
  r.reach('R',top,{fingers:V(.30,-.35,.9),thumb:top.clone().sub(f),elbow:V(-.42,-1,-.55),close:.95});
  r.tool(0,f,top.clone().sub(f));
};
const window_=(u,a,b,c,d)=>T.MathUtils.smoothstep(u,a,b)*(1-T.MathUtils.smoothstep(u,c,d)),AWAY=V(0,-4,0);

/** Tilting a vessel over an edge; half: from its middle to each palm. */
const empty=(r,u,half)=>{
  const k=window_(u,.16,.40,.66,.84);stoop(r,.08+.16*k);look(r,.16);
  const c=V(0,1.10+.06*k,.40+.10*k);
  for(const [s,x] of [['L',1],['R',-1]])r.reach(s,c.clone().add(V(x*half,-.03,-.02)),{fingers:V(-x*.35,-.25,.9),thumb:V(-x*.1,.9,.1),elbow:V(x,-.6,-.4),close:.45});
  r.tool(0,c,V(0,Math.cos(1.95*k),Math.sin(1.95*k)));
};

/** name: [recording to start from, seconds, frames, pose(rig, u from 0 to 1)] */
export const work={
  ...groundSeats,
  // One hand steadies the load on the head. It keeps the walk's own frames.
  // folk-pose.js moves the hand on to a jar or a bundle; see graspOf().
  carry:['walk',0,37,(r,u)=>{still(r,u);steady(r)}],
  // The same standing still.
  balance:['idle',8,90,r=>steady(r)],
  // An old man's stick goes with the other leg.
  walkStaff:['walk',0,37,(r,u)=>{
    const [x,y,z]=stick(u,...STICK);stoop(r,.05);
    onStick(r,V(x,y,z),.165+.17*z);
  }],
  standStaff:['idle',11,84,(r,u)=>{
    stoop(r,.05+.008*wave(u));onStick(r,V(-.34,0,.21),.235);
  }],
  sweep:['idle',3.2,48,(r,u)=>{
    const s=wave(u),c=wave(u,1,.25);
    stoop(r,.36+.05*c);for(const n of ['Spine1','Spine2'])r.bend(n,up,.16*s);look(r,.18);
    const foot=V(.42*s-.05,.02+.05*Math.max(0,c),.86+.05*c),top=V(.20+.10*s,1.13,.24);
    const dir=top.clone().sub(foot).normalize(),low=foot.clone().addScaledVector(dir,.66),high=foot.clone().addScaledVector(dir,1.06);
    r.reach('R',high,{fingers:V(.6,-.25,.6),thumb:dir.clone(),elbow:V(-1,-.35,-.3)});
    r.reach('L',low,{fingers:V(-.7,-.15,.6),thumb:dir.clone(),elbow:V(1,-.6,-.2)});
    r.tool(0,foot,dir);
  }],
  pound:['idle',1.4,24,(r,u)=>{
    // Lift slowly, drop fast.
    const y=u<.62?Math.sin(u/.62*Math.PI/2):Math.cos((u-.62)/.38*Math.PI/2),lift=.30*Math.max(0,y);
    stoop(r,.22-.22*y);look(r,.18);
    const at=V(0,.50+lift,.50);
    r.reach('R',V(0,.50+lift+.60,.48),{fingers:V(.5,.1,.8),thumb:up,elbow:V(-1,-.35,-.1)});
    r.reach('L',V(0,.50+lift+.38,.48),{fingers:V(-.5,.1,.8),thumb:up,elbow:V(1,-.55,-.1)});
    r.tool(0,at,up);
  }],
  spin:['idle',6.4,96,(r,u)=>{
    // The spindle falls as the thread is drawn out, then is wound up again.
    const f=u<.72?T.MathUtils.smoothstep(u,0,.72):1-T.MathUtils.smoothstep(u,.74,1);
    const y=1.02-.66*f,x=-.13+.012*wave(u,3),z=.30+.010*wave(u,4);
    look(r,.12+.22*f,-.10);
    // The distaff leans out over the left shoulder, clear of the face.
    r.reach('L',V(.27,1.20,.27),{fingers:V(-.7,.2,.5),thumb:up,elbow:V(.8,-.8,.1)});
    r.tool(1,V(.27,1.20,.27),V(.42,1,.22).normalize());
    r.reach('R',V(x,1.20+.02*wave(u,6),z),{fingers:V(.45,-.55,.6),thumb:V(.6,.6,.2),elbow:V(-.8,-.8,-.1),close:.45});
    const a=TAU*(u<.72?14*u:14*.72);
    r.tool(0,V(x,y,z),up,V(Math.cos(a),0,Math.sin(a)));
  }],
  chisel:['idle',1.6,24,(r,u)=>{
    // Two blows to a turn, each with a slow lift.
    const v=(u*2)%1,k=v<.68?Math.sin(v/.68*Math.PI/2):Math.cos((v-.68)/.32*Math.PI/2),jolt=v>.96?.004:0;
    stoop(r,.30);look(r,.20,.05);
    const tip=V(.02+.02*wave(u),.845,.48),dir=V(.10,1,-.42).normalize(),head=tip.clone().addScaledVector(dir,.235-jolt);
    r.reach('L',tip.clone().addScaledVector(dir,.145),{fingers:V(-.8,-.1,.5),thumb:dir,elbow:V(1,-.5,-.1)});
    r.tool(1,tip,dir);
    // The mallet turns about the wrist and lands on the chisel's head.
    const swing=k*.95,along=V(.75,.30-.35*(1-k),.55).normalize(),grip=head.clone().addScaledVector(dir,.05).add(V(-.17-.10*k,-.02+.23*k,-.10-.13*k));
    const handle=head.clone().addScaledVector(dir,.055+.26*swing).sub(grip).normalize();
    r.reach('R',grip,{fingers:V(.35,.1,.9),thumb:handle,elbow:V(-1,-.45,-.25)});
    r.tool(0,grip,handle,V(0,0,1));
  }],
  knead:['idle',1.8,28,(r,u)=>{
    const s=wave(u),c=wave(u,1,.25);
    stoop(r,.42+.09*s);look(r,.10);
    for(const [side,x] of [['L',.10],['R',-.10]])
      r.reach(side,V(x,.835-.012*c,.40+.10*s),{fingers:V(-x*2,-.35,1),thumb:V(-x*9,.3,.2),elbow:V(x*8,.1,-.5),close:.5});
    r.tool(0,V(0,.80,.40+.10*s),up);
  }],
  guard:['idle',10,75,(r,u)=>{
    // The spear stands on its butt spike. The shield hangs on the forearm.
    r.reach('R',V(-.44,1.24,.20),{fingers:V(-.15,.0,1),thumb:up,elbow:V(-.6,-.8,-.2)});
    r.tool(0,V(-.44,.012,.20),V(-.01,1,0));
    r.reach('L',V(.36,1.02,.26),{fingers:V(-.2,.0,1),thumb:up,elbow:V(1,-.55,-.4)});
    const e=r.pos('L_Forearm'),h=r.pos('L_Hand');
    r.tool(1,e.lerp(h,.45).add(V(.075,-.05,.02)),V(.22,1,-.05),V(.95,-.18,.30));
  }],
  lean:['idle',9,75,(r,u)=>{
    // Weight on a stick, one hand over the other.
    stoop(r,.20);look(r,-.10);
    const top=V(-.20,1.06,.36);
    r.reach('R',top,{fingers:V(.2,-.55,.8),thumb:V(.9,.1,-.1),elbow:V(-1,-.4,-.2),close:.7});
    r.tool(0,V(-.27,.0,.46),top.clone().sub(V(-.27,0,.46)));
  }],
  wheel:['sit',5,75,(r,u)=>{
    stoop(r,.20);look(r,.30);
    const h=.60+.06*wave(u);
    for(const [side,x] of [['L',1],['R',-1]])
      r.reach(side,V(x*(.075+.012*wave(u,2)),h,.60),{fingers:V(-x*.35,.1,1),thumb:up,elbow:V(x*1,-.3,-.1),close:.3});
    const a=TAU*u*6;r.tool(0,V(0,.0,.60),up,V(Math.sin(a),0,Math.cos(a)));
  }],
  pray:['idle',9,75,(r,u)=>{
    look(r,-.22);
    for(const [side,x] of [['L',1],['R',-1]])
      r.reach(side,V(x*.26,1.52+.015*wave(u),.36),{fingers:V(x*.08,1,.10),thumb:V(-x,.05,.25),elbow:V(x*.7,-1,.1),close:.06});
  }],
  // Seven more ways to sit, for the theatre, benches and doorsteps.
  sitTalk:['sit',7,60,(r,u)=>{
    for(const n of ['Spine','Spine1','Spine2'])r.bend(n,up,.13);look(r,.02,.25);
    const w=wave(u,2),h=r.pos('Spine2');
    r.reach('R',V(h.x-.10+.05*w,h.y-.02+.07*wave(u,3,.2),h.z+.36),{fingers:V(.35,.25+.2*w,.9),thumb:V(.1,1,-.2),elbow:V(-.8,-1,-.1),close:.22});
    r.reach('L',V(.17,.66,.33),{fingers:V(-.3,-.25,1),thumb:V(-1,.1,.1),elbow:V(1,-.2,-.4),close:.25});
  }],
  sitEat:['sit',8,72,(r,u)=>{
    const k=T.MathUtils.smoothstep(Math.cos(TAU*u*2),-.1,.75),h=r.pos('Head');look(r,.10+.06*k);
    r.reach('L',V(.09,.78,.34),{fingers:V(-.7,-.05,.7),thumb:V(.1,.6,.6),elbow:V(1,-.7,-.2),close:.75});
    r.reach('R',V(-.03,.80,.35).lerp(V(h.x-.02,h.y+.045,h.z+.155),k),{fingers:V(.6,.25+.4*k,.6-.8*k),thumb:V(.2,.8,.3),elbow:V(-1,-.8,-.05),close:.8});
    r.tool(0,r.hold('L'),V(.2,1,.1));
  }],
  sitPoint:['sit',7,60,(r,u)=>{
    for(const n of ['Spine1','Spine2'])r.bend(n,up,-.08);look(r,-.02,-.12);
    const h=r.pos('Spine2'),g=V(h.x-.32,h.y+.08+.015*wave(u,2),h.z+.52);
    r.reach('R',g,{fingers:V(-.35,.10,.95),thumb:V(.4,1,.1),elbow:V(-.6,-1,0),close:0});
    // The forefinger stays out while the others close.
    const n=r.inward('R'),axis=r.pos('R_Finger2').sub(r.pos('R_Hand')).cross(n).normalize();
    for(const f of [2,3,4])for(const e of ['','1','2'])if(r.bones[`R_Finger${f}${e}`])r.bend(`R_Finger${f}${e}`,axis,1.1);
    r.reach('L',V(.16,.66,.34),{fingers:V(-.25,-.25,1),thumb:V(-1,.1,.1),elbow:V(1,-.2,-.4),close:.2});
  }],
  sitChin:['sit',10,60,(r,u)=>{
    stoop(r,.34);look(r,-.12);const h=r.pos('Head');
    r.reach('R',V(h.x-.035,h.y-.045,h.z+.135),{fingers:V(.55,.75,.1),thumb:V(-.2,.6,.6),elbow:V(-.35,-1,.35),close:.75});
    r.reach('L',V(-.03,.69,.30),{fingers:V(-1,-.05,.35),thumb:V(.1,.5,.8),elbow:V(1,-.35,-.1),close:.35});
  }],
  sitClasp:['sit',10,60,(r,u)=>{
    stoop(r,.40+.02*wave(u));look(r,-.20);
    r.reach('R',V(-.022,.70,.44),{fingers:V(.75,-.25,.6),thumb:V(.15,.9,.2),elbow:V(-1,-.3,-.1),close:.65});
    r.reach('L',V(.022,.685,.45),{fingers:V(-.75,-.25,.6),thumb:V(-.15,.9,.2),elbow:V(1,-.3,-.1),close:.75});
  }],
  sitLean:['sit',10,60,(r,u)=>{
    // Weight back on one hand.
    stoop(r,-.20);look(r,.10,-.2);
    r.reach('L',V(.30,.50,-.20),{fingers:V(.5,-.35,.3),thumb:V(.1,.2,1),elbow:V(.6,.1,-1),close:.1});
    r.reach('R',V(-.15,.665,.30),{fingers:V(.3,-.2,1),thumb:V(1,.1,.1),elbow:V(-1,-.2,-.4),close:.3});
  }],
  sitCheer:['sit',2.4,36,(r,u)=>{
    // Clapping, as Athenians did (Demosthenes 21.226).
    const k=Math.abs(wave(u,2)),h=r.pos('Spine2');look(r,-.08);
    for(const [side,x] of [['L',1],['R',-1]])
      r.reach(side,V(x*(.03+.12*k),h.y+.02,h.z+.33),{fingers:V(-x*.15,.7,.7),thumb:V(-x*.2,.4,-.7),elbow:V(x,-.8,0),close:.05});
  }],
  // Astride a horse without stirrups (Xenophon, On Horsemanship 7).
  ride:['sit',6,48,(r,u)=>{
    const hip=r.pos('Pelvis');
    for(const [s,x] of [['L',1],['R',-1]]){
      r.limb(s+'_Thigh',s+'_Calf',s+'_Foot',V(x*.36,hip.y-.70,.10),V(x*.55,.25,1));
      r.swing(s+'_Foot',r.pos(s+'_Toe0').sub(r.pos(s+'_Foot')),V(x*.15,-.45,1));
      r.reach(s,V(x*.055,hip.y+.24,.34+.012*wave(u)),{fingers:V(-x*.45,-.1,.9),thumb:up,elbow:V(x*.8,-1,-.2),close:.95});
    }
  }],
  // A sack or jar on the shoulder. It keeps the walk's own frames.
  shoulder:['walk',0,37,(r,u)=>{
    still(r,u);
    for(const n of ['Spine1','Spine2'])r.bend(n,V(0,0,1),-.05);r.bend('Head',V(0,0,1),-.10);shouldered(r);
  }],
  // A pole over the right shoulder with a basket before and one behind, the asilla. The hand steadies it in front. Simonides
  // let a victor say that he once carried fish from Argos to Tegea on such a pole (Aristotle, Rhetoric 1365a, 1367b).
  shoulderPole:['walk',0,37,(r,u)=>{still(r,u);poled(r)}],
  restPole:['idle',7,60,r=>poled(r)],
  restLoad:['idle',6,60,(r,u)=>{
    for(const n of ['Spine1','Spine2'])r.bend(n,V(0,0,1),-.05);r.bend('Head',V(0,0,1),-.10);shouldered(r);
  }],
  // Women tear at the hair over the dead on Attic loutrophoroi.
  mourn:['idle',5,60,(r,u)=>{
    stoop(r,.26+.05*wave(u));look(r,.10);const h=r.pos('Head');
    r.reach('R',V(h.x-.105,h.y+.175+.012*wave(u,2),h.z+.045),{fingers:V(.6,.7,-.1),thumb:V(.4,-.3,-.8),elbow:V(-1,.15,.35),close:.35});
    r.reach('L',V(h.x+.10,h.y+.165+.012*wave(u,2,.3),h.z+.05),{fingers:V(-.6,.7,-.1),thumb:V(-.4,-.3,-.8),elbow:V(1,.15,.35),close:.35});
  }],
  // Tipping a libation from a shallow bowl on to an altar.
  libate:['idle',7,84,(r,u)=>{
    const k=T.MathUtils.smoothstep(wave(u),.0,.8);stoop(r,.10+.06*k);look(r,.22);
    r.reach('R',V(-.12,1.10-.04*k,.46),{fingers:V(.25,-.05-.25*k,.95),thumb:V(.9,.35-.9*k,-.1),elbow:V(-1,-.7,-.2),close:.5});
    r.tool(0,r.hold('R').add(V(0,.02,.05)),V(.75*k,1,.35*k));
    r.reach('L',V(.24,.98,.30),{fingers:V(-.5,.1,.8),thumb:up,elbow:V(1,-.9,-.2),close:.6});
  }],
  // Squatting on the heels over a throw of knucklebones.
  squat:['idle',4,60,(r,u)=>{
    const pelvis=r.bones.Pelvis,drop=.60;
    const feet=['L','R'].map(s=>[s,r.pos(s+'_Foot'),r.pos(s+'_Toe0')]);
    const p=pelvis.parent.worldToLocal(r.pos('Pelvis').add(V(0,-drop,-.10)));pelvis.position.copy(p);pelvis.updateMatrixWorld(true);
    r.bend('Pelvis',V(1,0,0),.32);
    for(const [s,foot,toe] of feet){
      const x=s==='L'?1:-1,goal=V(x*.15,foot.y+.055,foot.z+.02);
      r.limb(s+'_Thigh',s+'_Calf',s+'_Foot',goal,V(x*.42,.35,1));
      r.swing(s+'_Foot',r.pos(s+'_Toe0').sub(r.pos(s+'_Foot')),V(x*.35,-.75,1).normalize());
      r.swing(s+'_Toe0',V(x*.3,-.75,1).normalize(),V(x*.3,-.1,1).normalize());
    }
    stoop(r,.42);look(r,.12);
    const v=T.MathUtils.smoothstep(wave(u),-.2,.9);
    r.reach('R',V(-.06,.16+.34*v,.46),{fingers:V(.2,-.6+.9*v,.8),thumb:V(1,.2,0),elbow:V(-1,.1,.1),close:.45});
    r.reach('L',V(.24,.40,.20),{fingers:V(-.4,-.5,.8),thumb:V(-1,.2,.2),elbow:V(1,-.1,-.1),close:.35});
  }],
  // ---- For the named people of the story (cast.js).
  // Stylus on a folding board, with a look up now and then.
  write:['idle',8,48,(r,u)=>{
    const lift=T.MathUtils.smoothstep(Math.cos(TAU*(u-.86)),.72,.95);
    stoop(r,.10);look(r,.34-.36*lift);
    const at=V(.06,1.13,.33),dir=V(0,.72,-.69).normalize();
    r.reach('L',V(.17,1.06,.30),{fingers:V(-.75,-.05,.6),thumb:V(-.2,1,-.2),elbow:V(1,-.9,-.3),close:.45});
    r.tool(1,at,dir,V(0,.69,.72));
    const x=-.055+.10*((u*6)%1),y=1.17-.018*Math.floor((u*6)%4);
    r.reach('R',V(.05+x*.8,y+.030+.07*lift,.29-.06*lift),{fingers:V(.55,-.25,.75),thumb:V(.35,.85,-.2),elbow:V(-1,-.85,-.2),close:.62});
    r.tool(0,r.hold('R'),V(-.15,.75,-.35).normalize());
  }],
  // A small thing held close to the eyes in both hands.
  show:['idle',7,42,(r,u)=>{
    stoop(r,.12);look(r,.30);const y=1.24+.008*wave(u),z=.30;
    r.reach('R',V(-.030,y,z),{fingers:V(.65,.45,.6),thumb:V(.5,.6,-.6),elbow:V(-.8,-1,0),close:.72});
    r.reach('L',V(.034,y-.012,z+.004),{fingers:V(-.65,.40,.6),thumb:V(-.5,.6,-.6),elbow:V(.8,-1,0),close:.66});
    r.tool(0,V(0,y+.035,z+.02),V(.1*wave(u,2),1,.1));
  }],
  // Held out on an open palm.
  hold:['idle',7,42,(r,u)=>{
    r.reach('R',V(-.13,1.14+.006*wave(u),.47),{fingers:V(.12,.10,1),thumb:V(-1,.15,.05),elbow:V(-.6,-1,-.1),close:.20});
    r.tool(0,V(-.13,1.17,.49),up);
  }],
  point:['idle',7,42,(r,u)=>{
    const h=r.pos('R_UpperArm');for(const n of ['Spine1','Spine2'])r.bend(n,up,.07);
    r.reach('R',V(h.x-.20,h.y+.02+.02*wave(u,2),h.z+.56),{fingers:V(-.28,.05,.95),thumb:V(.5,.85,.1),elbow:V(-.7,-1,0),close:0});
    const n=r.inward('R'),axis=r.pos('R_Finger2').sub(r.pos('R_Hand')).cross(n).normalize();
    for(const f of [2,3,4])for(const e of ['','1','2'])if(r.bones[`R_Finger${f}${e}`])r.bend(`R_Finger${f}${e}`,axis,1.15);
  }],
  // Arms wrapped round herself, as women stand in their mantles on lekythoi.
  folded:['idle',9,45,(r,u)=>{
    stoop(r,.07+.012*wave(u));
    r.reach('R',V(.115,1.16,.215),{fingers:V(.95,.18,.05),thumb:V(.1,.9,.3),elbow:V(-1,-1,.15),close:.35});
    r.reach('L',V(-.105,1.09,.235),{fingers:V(-.95,.12,.10),thumb:V(-.1,.9,.3),elbow:V(1,-1,.10),close:.40});
  }],
  // On a stool or a doorstep, hands in the lap. Only for the body without a
  // recorded way to sit.
  sit:['idle',9,60,(r,u)=>{
    const pelvis=r.bones.Pelvis,feet=['L','R'].map(s=>[s,r.pos(s+'_Foot')]);
    pelvis.position.copy(pelvis.parent.worldToLocal(V(.004*wave(u),.545,-.06)));pelvis.updateMatrixWorld(true);
    for(const [s,foot] of feet){const x=s==='L'?1:-1,d=r.pos(s+'_Toe0').sub(r.pos(s+'_Foot'));
      r.limb(s+'_Thigh',s+'_Calf',s+'_Foot',V(x*(s==='L'?.105:.125),foot.y,s==='L'?.37:.31),V(x*.10,.6,1));
      r.swing(s+'_Foot',r.pos(s+'_Toe0').sub(r.pos(s+'_Foot')),d)}
    stoop(r,.10+.012*wave(u));look(r,.04);
    r.reach('L',V(.02,.665,.215),{fingers:V(-.85,-.10,.45),thumb:V(-.2,.8,.4),elbow:V(1,-.5,-.3),close:.30});
    r.reach('R',V(-.03,.70,.225),{fingers:V(.85,-.10,.45),thumb:V(.2,.8,.4),elbow:V(-1,-.5,-.3),close:.30});
  }],
  // Hands on the thighs, getting the wind back.
  breath:['idle',3.9,48,(r,u)=>{
    const b=wave(u,4);stoop(r,.62+.045*b);look(r,-.42);
    for(const [side,x] of [['L',1],['R',-1]]){const k=r.pos(side+'_Calf');
      r.reach(side,V(k.x+x*.015,k.y+.13,k.z+.085),{fingers:V(-x*.55,-.65,.45),thumb:V(-x*.9,.35,-.1),elbow:V(x*1,.05,-.4),close:.30})}
  }],
  // ---- Ways to stand about. Nobody waits like a soldier.
  stand:['idle',9,54,(r,u)=>{weight(r,1,u)}],
  standR:['idle',10,60,(r,u)=>{weight(r,-1,u,.03);r.bend('Spine2',up,.06)}],
  hip:['idle',9,54,(r,u)=>{weight(r,-1,u);fist(r,1)}],
  clasp:['idle',10,60,(r,u)=>{
    weight(r,1,u,.02);const y=.965+.004*wave(u,2);
    r.reach('R',V(-.022,y+.02,.215),{fingers:V(.85,-.3,.35),thumb:V(.15,.8,.5),elbow:V(-1,-.6,-.35),close:.5});
    r.reach('L',V(.028,y,.24),{fingers:V(-.85,-.3,.35),thumb:V(-.15,.8,.5),elbow:V(1,-.6,-.35),close:.6});
  }],
  behind:['idle',11,60,(r,u)=>{
    weight(r,-1,u,.02);stoop(r,-.04);
    r.reach('R',V(-.015,.93,-.225),{fingers:V(.8,-.45,-.1),thumb:V(.1,-.2,-1),elbow:V(-1,-.1,-.5),close:.5});
    r.reach('L',V(.03,.90,-.245),{fingers:V(-.8,-.45,-.1),thumb:V(-.1,-.2,-1),elbow:V(1,-.1,-.5),close:.6});
  }],
  // Chin on the hand, the elbow on the other arm.
  chin:['idle',10,60,(r,u)=>{
    weight(r,1,u);look(r,.06,.05);const h=r.pos('Head');
    r.reach('L',V(-.10,1.085,.225),{fingers:V(-.95,.05,.15),thumb:V(-.1,.9,.3),elbow:V(1,-1,.1),close:.4});
    r.reach('R',V(h.x-.03,h.y-.05,h.z+.135),{fingers:V(.55,.75,.1),thumb:V(-.2,.6,.6),elbow:V(-.25,-1,.2),close:.7});
  }],
  // A hand in the folds of the mantle, as speakers of the old school stood and
  // as Solon's statue on Salamis was shown (Aeschines 1.25).
  cloak:['idle',11,60,(r,u)=>{
    weight(r,1,u,.025);
    r.reach('L',V(.075,1.235+.004*wave(u,2),.20),{fingers:V(-.85,.30,.25),thumb:V(.3,.85,.3),elbow:V(.9,-1,0),close:.75});
  }],
  // A hand over the eyes against the sun.
  peer:['idle',8,54,(r,u)=>{
    weight(r,-1,u);r.bend('Spine1',up,.10*wave(u));const h=r.pos('Head');
    r.reach('R',V(h.x-.065,h.y+.125,h.z+.125),{fingers:V(.92,.12,.30),thumb:V(-.15,-.1,1),elbow:V(-1,-.15,.3),close:.08});fist(r,1);
  }],
  // ---- Work on the land (field-work.js).
  // One hand holds the bunch, the other cuts; then it goes into the basket.
  pick:['idle',6,84,(r,u)=>{
    const drop=window_(u,.56,.70,.78,.92),saw=u<.52?wave(u,9)*.012:0;
    crouch(r,.13+.05*drop,.10);stoop(r,.60+.20*drop);for(const n of ['Spine1','Spine2'])r.bend(n,up,.20*drop);look(r,-.10);
    const bunch=V(.05,.66+.04*wave(u),.56);
    r.reach('L',bunch.clone().lerp(V(.36,.50,.27),drop),{fingers:V(-.45,.10-.6*drop,.9),thumb:V(-.2,.9,.1),elbow:V(1,-.2,-.3),close:.6});
    r.reach('R',bunch.clone().add(V(-.075+saw-.12*drop,.11,-.03-.06*drop)),{fingers:V(.45,-.1,.9),thumb:V(.2,.9,-.1),elbow:V(-1,.0,-.2),close:.85});
    r.tool(0,r.hold('R'),V(.75,.15,.6).normalize());
    r.tool(1,u>.10&&u<.76?r.hold('L'):AWAY,up);
  }],
  // Treading time under the pole, a hand on its rope.
  tread:['idle',1.9,38,(r,u)=>{
    const feet=['L','R'].map(s=>[s,r.pos(s+'_Foot')]),pelvis=r.bones.Pelvis;
    pelvis.position.copy(pelvis.parent.worldToLocal(r.pos('Pelvis').add(V(.030*wave(u),-.045+.018*wave(u,2,.1),0))));pelvis.updateMatrixWorld(true);r.bend('Pelvis',V(0,0,1),.05*wave(u));
    for(const [s,foot] of feet){const x=s==='L'?1:-1,k=Math.max(0,-x*wave(u));r.limb(s+'_Thigh',s+'_Calf',s+'_Foot',V(x*.10,foot.y+.24*k,foot.z+.07*k),V(x*.25,.2,1))}
    stoop(r,.16);look(r,.22);r.bend('Spine2',up,-.10*wave(u));
    r.reach('R',V(-.05,1.19,.42),{fingers:V(.55,.05,.75),thumb:up,elbow:V(-1,-.6,0),close:.9});
    r.reach('L',V(.33,1.02+.05*wave(u,2),.12+.07*wave(u)),{fingers:V(.2,-.15,1),thumb:V(-.3,.9,0),elbow:V(1,-.7,-.4),close:.35});
  }],
  // The same with both fists on the hips, in the basket.
  treadHips:['idle',1.7,34,(r,u)=>{
    const feet=['L','R'].map(s=>[s,r.pos(s+'_Foot')]),pelvis=r.bones.Pelvis;
    pelvis.position.copy(pelvis.parent.worldToLocal(r.pos('Pelvis').add(V(.028*wave(u),-.045+.018*wave(u,2,.1),0))));pelvis.updateMatrixWorld(true);
    for(const [s,foot] of feet){const x=s==='L'?1:-1,k=Math.max(0,-x*wave(u));r.limb(s+'_Thigh',s+'_Calf',s+'_Foot',V(x*.09,foot.y+.22*k,foot.z+.06*k),V(x*.25,.2,1))}
    stoop(r,.10);look(r,.16);fist(r,1);fist(r,-1);
  }],
  // The two-pronged hoe: a slow lift, a fast stroke, a pull.
  hoe:['idle',2.4,40,(r,u)=>{
    const k=u<.58?T.MathUtils.smoothstep(u,.08,.58):1-T.MathUtils.smoothstep(u,.60,.76),a=-1.03+2.65*k,dir=V(.02,Math.sin(a),Math.cos(a)),low=1-k;
    crouch(r,.05+.07*low,.05*low);stoop(r,.10+.46*low);look(r,.02+.12*low);
    const grip=V(.05,.92+.12*k,.27+.03*k);if(u>.80)grip.z-=.06*Math.sin((u-.80)/.20*Math.PI);
    r.reach('L',grip,{fingers:V(-.6,-.3,.6),thumb:dir.clone(),elbow:V(1,-.5,-.3)});
    r.reach('R',grip.clone().addScaledVector(dir,.40),{fingers:V(.6,-.2,.6),thumb:dir.clone(),elbow:V(-1,-.4,-.2)});
    r.tool(0,grip,dir,V(0,-Math.cos(a),Math.sin(a)));
  }],
  // A stone from the heap to the top of the wall, settled with both hands.
  setStone:['idle',7,98,(r,u)=>{
    const k=T.MathUtils.smoothstep(u,.12,.42)*(1-T.MathUtils.smoothstep(u,.76,.95)),low=1-k,c=V(-.24,.20,.42).lerp(V(.06,.96,.52),k);c.x+=u>.45&&u<.70?.012*wave(u,14):0;
    crouch(r,.05+.33*low,.02+.16*low);stoop(r,.22+.66*low);look(r,-.02);
    for(const [s,x] of [['L',1],['R',-1]])r.reach(s,c.clone().add(V(x*.150,-.02,0)),{fingers:V(-x*.25,-.45,.85),thumb:V(-x*.2,.8,.4),elbow:V(x,-.3,-.4),close:.25});
    r.tool(0,u<.74?c:u<.97?V(.06,.96,.52):V(-.24,.20,.42),up);
  }],
  // Hand over hand on a well rope.
  draw:['idle',2.2,44,(r,u)=>{
    const s=wave(u);stoop(r,.24+.05*s);look(r,.20);r.bend('Spine2',up,.08*s);
    for(const [side,x,o] of [['L',1,0],['R',-1,.5]]){const t=(u+o)%1,pull=t<.62?t/.62:1-T.MathUtils.smoothstep(t,.62,1),off=t<.62?0:Math.sin((t-.62)/.38*Math.PI);
      r.reach(side,V(x*(.018+.05*off),.985+.17*pull,.60-.30*pull),{fingers:V(-x*.6,-.2,.75),thumb:V(0,.8,-.4),elbow:V(x,-.7,-.2),close:.95-.6*off})}
  }],
  drink:['idle',8,80,(r,u)=>{
    const k=window_(u,.12,.30,.62,.80),h=r.pos('Head');weight(r,1,u,.02);look(r,-.16*k);
    r.reach('R',V(-.13,1.12,.36).lerp(V(h.x-.012,h.y+.040,h.z+.185),k),{fingers:V(.65,.15,.65),thumb:V(.3,.8,.1),elbow:V(-1,-.75,.05),close:.6});
    r.tool(0,r.hold('R').add(V(.03,.01,.03)),V(0,1,-.75*k));
  }],
  // Turning the bunches on the mats.
  turnOver:['idle',5,70,(r,u)=>{
    // In a long skirt she bends from the hips; deep knees would push the cloth away from her calves.
    const robe=r.woman;crouch(r,robe?.09:.30,robe?.10:.20);stoop(r,robe?1.35:.95);look(r,-.12);
    for(const [s,x,o] of [['L',1,0],['R',-1,.4]])r.reach(s,V(x*.13+.09*wave(u,1,o),.15+.06*Math.max(0,wave(u,3,o)),.56+.05*wave(u,2,o)),{fingers:V(-x*.2,-.75,.6),thumb:V(-x*.8,.1,.4),elbow:V(x,.1,-.2),close:.4});
  }],
  // Out of a heap on the ground with both hands, and into the basket at the left.
  scoop:['idle',4.6,70,(r,u)=>{
    const k=window_(u,.30,.50,.66,.86),dip=window_(u,.04,.16,.22,.34),robe=r.woman;
    crouch(r,robe?.20:.54,robe?.18:.20);stoop(r,(robe?1.70:1.52)-.22*k);for(const n of ['Spine1','Spine2'])r.bend(n,up,.26*k);look(r,-.12);
    const open=window_(u,.50,.56,.76,.94);
    for(const [s,x] of [['L',1],['R',-1]])r.reach(s,V(x*.085,.30-.10*dip,.45+.06*dip).lerp(V(.40+x*.075,.335,.235),k).add(V(0,.08*Math.sin(Math.PI*k),0)),
      {fingers:V(-x*.35,-.55+.25*k,.7),thumb:V(-x*.2,.6,.5),elbow:V(x,.05,-.25),close:.55-.35*open});
  }],
  // Emptying a basket or a jar over an edge at the height of the belt.
  tip:['idle',6,84,(r,u)=>empty(r,u,.215)],
  // The same with a jar: the palms lie on its belly.
  pour:['idle',6,84,(r,u)=>empty(r,u,.132)],
  // The tortoise-shell lyre, struck and damped: the boy at the vintage sings
  // the Linos song to it (Iliad 18.569-572).
  lyre:['sit',3.6,54,(r,u)=>{
    look(r,.06,.10*wave(u));const w=wave(u,3);
    r.reach('L',V(.125,1.07+.012*wave(u,2),.27),{fingers:V(-.45,.75,.35),thumb:V(-.2,.5,-.8),elbow:V(1,-.9,-.1),close:.25});
    r.reach('R',V(.02+.075*w,.93-.02*w,.385),{fingers:V(.85,-.25,-.25),thumb:V(-.1,.9,.3),elbow:V(-1,-.7,.1),close:.75});
    r.tool(0,V(.12,.80,.29),V(.20,1,.05));
  }],
  // Two pipes at the mouth, a hand on each, as on every vase with a drinking
  // party. The weight goes from one foot to the other in time.
  pipes:['idle',3.3,48,(r,u)=>{
    weight(r,1,u,.02);stoop(r,.03+.02*wave(u,2));look(r,-.03+.02*wave(u,2),.05*wave(u));const h=r.pos('Head'),mouth=V(h.x,h.y-.012,h.z+.128),down_=V(0,-.52,.85).normalize();
    for(const [s,x] of [['L',1],['R',-1]])r.reach(s,mouth.clone().addScaledVector(down_,.20+.012*wave(u,4,x*.2)).add(V(x*.050,-.012,0)),{fingers:V(-x*.55,.55,.45),thumb:V(-x*.3,.4,-.8),elbow:V(x,-.75,-.05),close:.55});
    r.tool(0,mouth,down_.clone().negate());
  }],
  // On the back in the shade, one knee up and an arm under the head.
  sleep:['idle',5.6,42,(r,u)=>{
    const pelvis=r.bones.Pelvis,b=.5+.5*wave(u);
    r.bend('Pelvis',V(1,0,0),-Math.PI/2);pelvis.position.copy(pelvis.parent.worldToLocal(V(0,.135,0)));pelvis.updateMatrixWorld(true);
    r.bend('Spine1',V(1,0,0),-.03*b);
    r.limb('R_Thigh','R_Calf','R_Foot',V(-.13,.085,.86),V(-.35,1,.1));r.limb('L_Thigh','L_Calf','L_Foot',V(.16,.085,.47),V(.20,1,.1));
    r.swing('L_Foot',r.pos('L_Toe0').sub(r.pos('L_Foot')),V(.15,-.2,1));r.swing('R_Foot',r.pos('R_Toe0').sub(r.pos('R_Foot')),V(-.45,.75,.35));
    r.reach('R',V(-.02,.285+.014*b,-.24),{fingers:V(.8,.05,.45),thumb:V(.2,.3,-.9),elbow:V(-1,-.1,-.1),close:.3});
    const h=r.pos('Head');r.reach('L',V(h.x+.05,.075,h.z-.07),{fingers:V(-1,.05,-.1),thumb:V(0,.3,-1),elbow:V(1,.12,-.3),close:.2});
    r.tool(0,V(h.x,h.y+.02,h.z),V(0,0,-1),V(0,1,0));
  }],
  run:['walk',0,37,(r,u)=>jog(r,u)],
  skip:['walk',0,37,(r,u)=>skip(r,u)],
  // Once through and no further: see getUp() in folk-life.js.
  rise:['idle',2.1,64,(r,u)=>rise(r,u),true],
  // On the bare hillside, as the Assembly sat: knees up, hands round the shins.
  ground:['idle',9,60,(r,u)=>{onGround(r,u);for(const [s,x] of [['L',1],['R',-1]])r.reach(s,V(x*.035,.30,.55),{fingers:V(-x*.8,-.15,.5),thumb:V(-x*.1,.9,.2),elbow:V(x,-.2,-.1),close:.6})}],
  // The same with the right hand up: a vote (cheirotonia).
  groundHand:['idle',5,40,(r,u)=>{onGround(r,u,-.10);const h=r.pos('R_UpperArm');
    r.reach('R',V(h.x-.10+.012*wave(u,2),h.y+.52,h.z+.10),{fingers:V(-.05,1,.02),thumb:V(1,.1,-.1),elbow:V(-1,.1,.2),close:.05});
    r.reach('L',V(.10,.36,.44),{fingers:V(-.5,-.3,.8),thumb:V(-1,.2,.2),elbow:V(1,-.3,-.2),close:.3})}],
  handUp:['idle',6,48,(r,u)=>{const h=r.pos('R_UpperArm');look(r,-.10);
    r.reach('R',V(h.x-.10+.015*wave(u,2),h.y+.53,h.z+.08),{fingers:V(-.05,1,.02),thumb:V(1,.1,-.1),elbow:V(-1,.1,.2),close:.05})}],
  // Shouting downhill, one arm thrown forward.
  shout:['idle',2.2,30,(r,u)=>{const h=r.pos('R_UpperArm'),k=.5+.5*wave(u);stoop(r,.12+.08*k);look(r,-.18);
    r.reach('R',V(h.x-.12,h.y+.02+.26*k,h.z+.42-.10*k),{fingers:V(-.1,.45,.9),thumb:V(1,.3,0),elbow:V(-1,-.3,-.1),close:.35})}],
  // Two wrestlers at the first hold: knees bent, brow to brow, hands on the other's
  // shoulder and arm. Two men a metre apart who face each other both do this.
  grapple:['idle',3.4,54,(r,u)=>{
    const k=wave(u),pelvis=r.bones.Pelvis;crouch(r,.13+.02*wave(u,2),.10);
    for(const [s,x] of [['L',1],['R',-1]]){const f=r.pos(s+'_Foot');r.limb(s+'_Thigh',s+'_Calf',s+'_Foot',f.add(V(x*.07,0,x*.15)),V(x*.35,.1,1))}
    pelvis.updateMatrixWorld(true);stoop(r,.50+.05*k);look(r,-.12);r.bend('Spine2',up,.12*k);
    r.reach('L',V(.17+.02*k,1.24+.02*k,.66),{fingers:V(-.35,.25,.9),thumb:V(-.4,.85,.1),elbow:V(1,-.5,-.1),close:.35});
    r.reach('R',V(-.20+.02*k,1.09-.03*k,.62),{fingers:V(.35,.05,.9),thumb:V(.3,.9,.1),elbow:V(-1,-.6,-.1),close:.45});
  }],
  // The spear drawn back at the height of the ear and driven forward over the shield.
  thrust:['idle',2.6,44,(r,u)=>{
    const k=T.MathUtils.smoothstep(u,.50,.62)*(1-T.MathUtils.smoothstep(u,.72,.98));crouch(r,.05+.05*k,-.05*k);stoop(r,.06+.22*k);look(r,.02);
    r.bend('Spine2',up,-.30+.52*k);const h=r.pos('Head'),g=V(-.25+.08*k,h.y+.06-.02*k,-.02+.52*k),dir=V(.10-.06*k,-.12-.06*k,1).normalize();
    r.reach('R',g,{fingers:V(.55,.75,.1),thumb:V(-.1,.1,-1),elbow:V(-1,.0,-.35)});r.tool(0,r.hold('R').addScaledVector(dir,-1.02),dir,up);
    r.reach('L',V(.30,1.08,.34),{fingers:V(-.2,.0,1),thumb:up,elbow:V(1,-.55,-.4)});
    const e=r.pos('L_Forearm'),q=r.pos('L_Hand');r.tool(1,e.lerp(q,.45).add(V(.055,-.03,.05)),V(.12,1,-.05),V(.55,-.10,.82));
  }],
  // The run, with one fist at the shoulder on the neck of a bag.
  runBag:['walk',0,37,(r,u)=>{jog(r,u);holdNeck(r)}],
  standBag:['idle',6,60,r=>holdNeck(r)],
};

/** Read every movement of one body into a table with one row for each frame. */
export async function bake(rig,recordings,pause){
  // The recordings begin at their first key, a thirtieth of a second in, and the last key is the first again. Read from nought they stood still
  // for a moment in every stride, all of the town.
  const jobs=[],begin=clip=>Math.min(.05,clip.tracks.reduce((t,q)=>Math.min(t,q.times[0]),9)),stride=clip=>Math.round((clip.duration-begin(clip))*30);
  for(const [name,clip] of Object.entries(recordings)){
    // Standing people move slowly. Half the recorded frames are enough.
    const walking=/walk|stroll/.test(name),fps=walking?30:15,count=walking?stride(clip)+1:Math.floor(Math.min(clip.duration,24)*fps),t0=walking?begin(clip):0;
    jobs.push({name,clip,fps,count,loop:walking,pose:null,from:f=>t0+f/fps});
  }
  for(const [name,[base,seconds,frames,pose,once]] of Object.entries(work)){
    if(name==='sit'&&recordings.sit)continue;
    const clip=recordings[base];
    if(!clip)continue;
    const loops=base==='walk';
    if(once){jobs.push({name,clip,loop:false,once,pose,fps:frames/seconds,count:frames+1,from:()=>0});continue}
    // A slow swing through a few seconds of the recording comes back to its start.
    jobs.push({name,clip,loop:true,pose,fps:loops?30:(frames)/seconds,count:loops?stride(clip)+1:frames+1,
      from:f=>loops?begin(clip)+f/30:clip.duration*.5-Math.min(clip.duration*.4,seconds*.25)*Math.cos(TAU*f/frames)});
  }
  // The run keeps the clock of the recorded walk: the left foot lands at the same moment in both.
  rig.lands=0;if(recordings.walk){rig.play(recordings.walk);const n=stride(recordings.walk);let far=-9;for(let f=0;f<n;f++){rig.at(begin(recordings.walk)+f/30);const z=rig.pos('L_Foot').z-rig.pos('Pelvis').z;if(z>far){far=z;rig.lands=f/n+.05}}}
  // The seat and the standing body, for what lies between them.
  const taken=()=>({bones:rig.start.map(([o])=>[o.position.clone(),o.quaternion.clone()]),pos:Object.fromEntries(['Pelvis','L_Foot','R_Foot'].map(n=>[n,rig.pos(n)])),toe:Object.fromEntries(['L','R'].map(s=>[s,rig.pos(s+'_Toe0').sub(rig.pos(s+'_Foot'))]))});
  if(recordings.idle){
    rig.play(recordings.idle);rig.at(0);rig.upright=taken();
    if(recordings.sit){rig.play(recordings.sit);rig.at(0)}else{const [,s,,draw]=work.sit,d=recordings.idle.duration;rig.at(d*.5-Math.min(d*.4,s*.25));draw(rig,0)}rig.seated=taken();
  }
  const rows=jobs.reduce((n,j)=>n+j.count,0),width=rig.columns*3,data=new Float32Array(rows*width*4),clips={};
  let row=0,started=performance.now();
  for(const j of jobs){
    rig.play(j.clip);
    clips[j.name]={row,frames:j.count-1,seconds:(j.count-1)/j.fps,loop:j.loop};
    for(let f=0;f<j.count;f++){
      rig.at(j.from(f));
      j.pose?.(rig,j.once?f/(j.count-1):(f%(j.count-1))/(j.count-1));
      rig.write(data,row*width*4);row++;
      if(performance.now()-started>7){await pause();started=performance.now()}
    }
    // The end of a recorded stride never quite meets its beginning. The last
    // third closes the gap by degrees, or the back would twitch at every stride.
    const n=j.count-1,W=width*4,from=(row-j.count)*W,end=from+n*W;
    if(j.loop&&/walk|stroll/.test(j.clip.name)){
      const gap=Float32Array.from({length:W},(_,i)=>data[from+i]-data[end+i]),m=Math.round(n/3);
      for(let f=n-m+1;f<=n;f++){const u=(f-n+m)/m,w=u*u*(3-2*u),o=from+f*W;for(let i=0;i<W;i++)data[o+i]+=w*gap[i]}
    }
  }
  if(clips.skip)clips.skip.lands=rig.lands;
  // The same pictures under two names: the cloth of a seat goes with the first, that of one who stands with the second.
  if(clips.rise)clips.sitRise=clips.rise;
  const texture=new T.DataTexture(data,width,rows,T.RGBAFormat,T.FloatType);
  texture.needsUpdate=true;
  return {texture,clips,rows,width};
}
