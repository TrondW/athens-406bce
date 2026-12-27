// Sample canonical angles rather than copying quaternions between dissimilar
// skeletons. hands.js supplies the mirrored joint axes and anatomical stops.
import {Vector3,Quaternion} from 'three';
import {smooth} from './hero-gait.js';
import {takes,keys} from '../data/handcraft.js';
import {within,SHAPES} from '../living/hands.js';
export {takes};
const stride=24;
export function sampleHand(name,frame,out=new Float32Array(stride)){
  const {offset,frames}=takes[name],end=frames-1;
  const t=Math.max(0,Math.min(end,frame)),i=Math.floor(t/3);
  const a=offset+stride*i,b=a+(3*i<end?stride:0),u=(t-3*i)/Math.max(1,Math.min(3,end-3*i));
  for(let k=0;k<stride;k++){
    const v=keys.charCodeAt(a+k);
    out[k]=(v+(keys.charCodeAt(b+k)-v)*u-75)/1.5;
  }
  within(out);
  return out;
}

// Nothing overrides a fitted prop, a ledge, the folds of a cloak or a rein.
export function restHands(pose,time,tight,pace=0){
  for(const side of ['L','R']){
    const h=pose[side+'hand'];
    if(!h||h.asked||h.holds||h.lent)continue;
    const t=time+(side==='L'?.37:0),f=t%19;
    const name=f>14&&f<14+(takes.Fidget.frames-1)/60?'Fidget':'Rest';
    const key=name==='Rest'?(t*60)%(takes.Rest.frames-1):(f-14)*60;
    const track=sampleHand(name,key,h.track??=new Float32Array(stride));
    // Let idle fidgets die away with the first steps. The outer
    // fingers fold farther than the index in a relaxed running fist.
    const weight=(1-.84*tight)*(name==='Rest'?.72:.86)*(1-pace);
    const fold=pace*smooth(tight,.12,.92);
    if(fold)for(let j=0;j<21;j++){
      const k=j<4?.22:j<16?.43:.29;
      h.want[j]+=(SHAPES.closed[j]-h.want[j])*k*fold;
    }
    for(let j=0;j<21;j++)h.want[j]+=(track[j]-h.want[j])*weight;
  }
}

const along=new Vector3(),across=new Vector3(),normal=new Vector3();
const goal=new Vector3(),pole=new Vector3();
const rad=Math.PI/180;

// Apply the small wrist track to the intended hand frame. Solve the elbow
// afterwards, so wrist roll never translates a hand away from its target.
export function reachTrack(pose,side,where,elbow,fingers,thumb,track,turn,weight){
  const mirror=side==='L'?-1:1;
  along.copy(fingers).normalize();
  across.copy(thumb).addScaledVector(along,-thumb.dot(along)).normalize();
  normal.crossVectors(along,across).normalize();
  along.applyAxisAngle(normal,track[23]*rad*weight);
  across.applyAxisAngle(normal,track[23]*rad*weight);
  along.applyAxisAngle(across,mirror*track[22]*rad*weight);
  across.applyAxisAngle(along,mirror*track[21]*rad*weight);
  pose.reach(side,where,{elbow,fingers:along,thumb:across,turn});
}
const forward=new Vector3(),thumb=new Vector3();
const prior=[new Quaternion(),new Quaternion(),new Quaternion()];

// Lift the hands one after the other. The return blends against the current
// walking pose, including if a new movement cuts the inspection short.
export function inspectHands(hero,dt){
  const action=hero.inspection;
  if(!action)return;
  const m=hero.motion,pose=m.pose,w=hero.walker;
  if(!hero.embodied||hero.vault||hero.held||hero.locked||hero.swim.on||hero.gesture||!w._isGrounded){
    hero.inspection=null;return;
  }
  action.time+=dt;
  if(hero.now>.45||w.isCrouching)action.done=true;
  if(action.done)action.release+=dt;
  if(action.release>=.38||action.time>4.4){hero.inspection=null;return}
  for(const side of ['R','L']){
    const sign=side==='L'?1:-1,t=action.time-(sign>0?.21:0);
    const u=smooth(t,0,.65)*(1-smooth(t,3.43,4.13))*(1-smooth(action.release,0,.38));
    if(!u)continue;
    const h=pose[side+'hand'],name=sign>0?'Stretch':'Fidget';
    const track=sampleHand(name,Math.max(0,t-.43)*(takes[name].frames-1)/3,h.track??=new Float32Array(stride));
    const turn=smooth(t,.78,1.7)*(1-smooth(t,2.48,3.48));
    const drop=Math.min(.2,Math.max(0,-w.pitch-.26)*.32);
    pose.hold(side,goal);
    goal.x+=(sign*(.182-.043*turn)-goal.x)*u;
    goal.y+=(1.391+.044*turn-.046*(sign>0)-drop-goal.y)*u;
    goal.z+=(.49+.034*Math.sin(t*2.2)-goal.z)*u+.055*Math.sin(Math.PI*u);
    pole.set(sign*.57,-.9,-.28);
    forward.set(-sign*.22,.52+.37*turn,.74-.26*turn);
    thumb.set(sign*(.28+.5*turn),.58,-.7);
    // At very low weight a solved elbow can choose the opposite side
    // of a nearly straight arm. Fade in its local rotations as well.
    const joints=h.armIndices??=['UpperArm','Forearm','Hand'].map(n=>pose.at[side+'_'+n]);
    if(u<.28)for(let j=0;j<3;j++)prior[j].copy(pose.list[joints[j]].q);
    reachTrack(pose,side,goal,pole,forward,thumb,track,u,.48);
    if(u<.28){
      for(let j=0;j<3;j++)pose.list[joints[j]].q.slerp(prior[j],1-smooth(u,0,.28));
      pose.refresh(joints[0]);
    }
    pose.grip(side,.25);
    // Fidget pinches near the thumb. The receiving index has a longer
    // middle segment, so soften its distal curl as it meets the thumb.
    for(let j=0;j<21;j++){
      const take=name==='Fidget'&&j<4?[1,.88,.72,.61][j]:1;
      h.want[j]+=(track[j]*take-h.want[j])*u;
    }
  }
}

// A ledge is a plane, unlike a bar. Retain the timing of each digit as it
// approaches and leaves, but stop its pads at the stone once it takes weight.
export function ledgeGrip(m,side,top,weight,release=false){
  const h=m.pose[side+'hand'];
  if(!h||weight<=0)return;
  const frame=release?23+26*weight:weight*49;
  const take=sampleHand('TakeHold',frame,h.track??=new Float32Array(stride));
  m.pose.grip(side,.30);
  for(let j=0;j<21;j++)h.want[j]+=(take[j]-h.want[j])*weight;
  h.want[16]+=(41-h.want[16])*weight;
  h.want[17]+=(19-h.want[17])*weight;
  h.want[18]+=(4-h.want[18])*weight;
  h.want[19]+=(9-h.want[19])*weight;
  h.want[20]+=(7-h.want[20])*weight;
  h.catch=0;
  h.seat=(top-m.y)/m.scale-.0095;
  h.load=smooth(weight,.68,.99);
}

// Anticipate the handle with its recorded approach. Seat against the actual
// dimensions of the prop, in a cascade from the middle pair to the index.
// During placement the thumb clears before the other digits let go.
const closeAt=[.87,.76,.78,.82,.81],openAt=[.82,.77,.76,.79,.9];
export function wrapHandle(pose,side,fit,phase,placing){
  const h=pose[side+'hand'];
  if(!h)return;
  const cue=takes.Handle.events;
  const t=placing?cue.Release+(1-phase)*55:cue.Seat+Math.max(0,phase-.72)/.28*(cue.Close-cue.Seat);
  const track=sampleHand('Handle',t,h.track??=new Float32Array(stride));
  pose.grip(side,.12);
  for(let i=0;i<21;i++){
    const digit=i>>2;
    const from=(placing?openAt:closeAt)[digit],lock=smooth(phase,from,1);
    const ready=h.want[i]+(track[i]-h.want[i])*smooth(phase,.25,.78)*.45;
    h.want[i]=ready+(fit[i]-ready)*lock;
  }
  h.contact=smooth(phase,.82,1);
}

const acrossBody=new Vector3(1,0,0),upBody=new Vector3(0,1,0),oldWrist=new Quaternion();
const swingSides=[['L',1,.5],['R',-1,0]];
export function swingHands(hero,dt){
  const m=hero.motion,w=hero.walker,p=m.pose;
  const busy=hero.doorReach||hero.vault||hero.swim.on||hero.held||hero.locked||hero.inspection||
    hero.practice?.weight||hero.gesture||hero.bed||hero.horse?.state==='led'||
    m.jolt?.lift?.off||m.carry!=='none'||m.jolt?.hand||m.stoops?.x>.05;
  // Let the leap layer release before building up the running swing.
  // Otherwise it arrives at full weight on the first free frame.
  const target=busy||!w._isGrounded||m.jolt?.leap?.u>.004?0:smooth(hero.now,.24,1.4)*(1-smooth(m.crouch,.12,.67));
  const weight=hero.swing=(hero.swing??0)+(target-(hero.swing??0))*(1-Math.exp(-14*dt));
  if(busy||weight<.005)return;
  const gain=smooth(weight,0,1);
  const run=gain*smooth(hero.now,2.1,5.8);
  for(const [side,sign,offset] of swingSides){
    const h=p[side+'hand'];
    if(h.asked||h.holds||h.lent)continue;
    const upper=side+'_UpperArm',lower=side+'_Forearm',wrist=side+'_Hand';
    // Let a forward elbow lift the hand. The rear shoulder still swings
    // freely. No extra stride oscillator or sideways steering of the hand.
    // The elbow starts forward before the hand. Carry a little flexion
    // through the return instead of fully extending between running pumps.
    const forward=smooth(p.P(wrist).z,-.09,.46);
    const cycle=2*Math.PI*(m.phase-offset);
    const drive=run*forward;
    p.bend(upper,acrossBody,.085*(gain-run)*forward-.155*drive);
    p.bend(lower,acrossBody,-.24*drive-.092*run-.095*(gain-run)*forward);
    // When the shoulder rolls in, keep the fist on its own side of
    // the sternum. Let the arm fall back freely as the elbow passes.
    const palm=p.hold(side,goal),lever=palm.z-p.P(upper).z;
    const inward=Math.max(0,.178-sign*palm.x);
    if(inward>0&&lever>.05){
      const angle=Math.atan2(inward,lever);
      p.bend(upper,upBody,sign*run*smooth(lever,.05,.31)*Math.min(.31,angle));
    }
    along.subVectors(p.P(wrist),p.P(lower)).normalize();
    across.set(0,along.z,-along.y).normalize().applyAxisAngle(along,sign*.32);
    normal.crossVectors(along,across).normalize();
    const lag=(.050+.025*run)*Math.sin(cycle-.56);
    along.applyAxisAngle(normal,.025-lag);
    oldWrist.copy(p.Q(wrist));
    p.palm(side,along,across);
    p.setQ(wrist,oldWrist.slerp(p.Q(wrist),gain*.86));
    p.spare(side);p.share(side);
  }
}

// On release, sleeve and free-arm corrections start on the same tick.
// Retain the difference in joint space for a few frames so the running
// pose keeps moving beneath it. A new contact always takes priority.
export function releaseStride(hero,dt){
  const m=hero.motion,p=m.pose,leap=m.jolt?.leap;
  let state=hero.strideRelease;
  if(!state&&!(leap?.u>.004))return;
  if(!hero.embodied||!hero.walker._isGrounded||hero.vault||hero.wallStep||hero.gesture||
    hero.held||hero.locked||hero.swim.on||hero.bed||hero.horse?.state==='led'||hero.doorReach||
    hero.inspection||hero.practice?.weight||m.carry!=='none'||dt>.08){
    if(state)state.time=-1;
    return;
  }
  if(leap?.u>.004){
    if(!state||state.pose!==p){
      const joints=['L','R'].flatMap(s=>['_Clavicle','_UpperArm','_Forearm','_Hand']
        .map(name=>({index:p.at[s+name],offset:new Quaternion()})));
      state=hero.strideRelease={pose:p,joints,time:0};
    }
    for(const j of state.joints)j.offset.copy(p.list[j.index].q);
    state.time=0;
    return;
  }
  if(state.time<0||state.pose!==p||p.Lhand.asked||p.Rhand.asked){
    state.time=-1;
    return;
  }
  if(!dt)return;
  const initial=state.time===0;
  state.time+=dt;
  if(state.time>=.105){state.time=-1;return}
  const hold=1-smooth(state.time,0,.105);
  for(const j of state.joints){
    const q=p.list[j.index].q;
    if(initial)j.offset.premultiply(oldWrist.copy(q).invert());
    q.multiply(oldWrist.identity().slerp(j.offset,hold));
  }
  for(const s of ['L','R']){
    p.refresh(p.at[s+'_Clavicle']);
    p.spare(s);p.share(s);
  }
}
